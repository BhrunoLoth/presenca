//! Presença v1: registro de check-in por endereço, com upgrade in-place controlado pelo admin.
//!
//! Esquema de armazenamento v1 (a v2 vai migrar estes dados, então não renomeie as chaves):
//! - instance  `Admin`            -> Address
//! - instance  `Total`            -> u32  (soma de todos os check-ins)
//! - persistent `Checkins(Address)` -> u32  (check-ins de cada participante)
#![no_std]

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, Address, BytesN, Env};

/// Ledgers por dia (~5 s por ledger).
const DAY_IN_LEDGERS: u32 = 17_280;
/// Quando o TTL restante cair abaixo disso, estende.
const TTL_THRESHOLD: u32 = 30 * DAY_IN_LEDGERS;
/// Novo TTL após extensão. Dados da v1 não podem arquivar antes do upgrade para a v2.
const TTL_EXTEND_TO: u32 = 60 * DAY_IN_LEDGERS;

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Total,
    Checkins(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
}

#[contract]
pub struct Presenca;

fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn read_admin(env: &Env) -> Result<Address, Error> {
    env.storage()
        .instance()
        .get(&DataKey::Admin)
        .ok_or(Error::NotInitialized)
}

#[contractimpl]
impl Presenca {
    /// Chamado uma única vez no deploy (`deployArgs.admin` no caatinga.config.ts).
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Total, &0u32);
        bump_instance(&env);
    }

    /// Registra um check-in do participante. Exige a assinatura do próprio participante.
    /// Retorna o número de check-ins dele depois desta chamada.
    pub fn check_in(env: Env, attendee: Address) -> u32 {
        attendee.require_auth();

        let key = DataKey::Checkins(attendee);
        let count: u32 = env.storage().persistent().get(&key).unwrap_or(0) + 1;
        env.storage().persistent().set(&key, &count);
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);

        let total: u32 = env
            .storage()
            .instance()
            .get(&DataKey::Total)
            .unwrap_or(0)
            + 1;
        env.storage().instance().set(&DataKey::Total, &total);
        bump_instance(&env);

        count
    }

    pub fn checkins(env: Env, attendee: Address) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::Checkins(attendee))
            .unwrap_or(0)
    }

    pub fn total(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::Total).unwrap_or(0)
    }

    pub fn admin(env: Env) -> Result<Address, Error> {
        read_admin(&env)
    }

    pub fn version() -> u32 {
        1
    }

    /// Troca o WASM mantendo o mesmo contractId e o storage.
    /// O nome do parâmetro precisa ser `new_wasm_hash`: é o que o `ctg upgrade` envia.
    pub fn upgrade(env: Env, new_wasm_hash: BytesN<32>) -> Result<(), Error> {
        read_admin(&env)?.require_auth();
        env.deployer().update_current_contract_wasm(new_wasm_hash);
        Ok(())
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::{Address as _, AuthorizedFunction, AuthorizedInvocation};
    use soroban_sdk::{IntoVal, Symbol};

    fn setup() -> (Env, Address, PresencaClient<'static>) {
        let env = Env::default();
        let admin = Address::generate(&env);
        let id = env.register(Presenca, (admin.clone(),));
        let client = PresencaClient::new(&env, &id);
        (env, admin, client)
    }

    #[test]
    fn constructor_sets_admin_and_zero_total() {
        let (_env, admin, client) = setup();
        assert_eq!(client.admin(), admin);
        assert_eq!(client.total(), 0);
        assert_eq!(client.version(), 1);
    }

    #[test]
    fn check_in_counts_per_attendee_and_total() {
        let (env, _admin, client) = setup();
        env.mock_all_auths();
        let ana = Address::generate(&env);
        let bia = Address::generate(&env);

        assert_eq!(client.check_in(&ana), 1);
        assert_eq!(client.check_in(&ana), 2);
        assert_eq!(client.check_in(&bia), 1);

        assert_eq!(client.checkins(&ana), 2);
        assert_eq!(client.checkins(&bia), 1);
        assert_eq!(client.checkins(&Address::generate(&env)), 0);
        assert_eq!(client.total(), 3);
    }

    #[test]
    fn check_in_requires_attendee_auth() {
        let (env, _admin, client) = setup();
        env.mock_all_auths();
        let ana = Address::generate(&env);
        client.check_in(&ana);

        assert_eq!(
            env.auths(),
            std::vec![(
                ana.clone(),
                AuthorizedInvocation {
                    function: AuthorizedFunction::Contract((
                        client.address.clone(),
                        Symbol::new(&env, "check_in"),
                        (ana.clone(),).into_val(&env),
                    )),
                    sub_invocations: std::vec![],
                }
            )]
        );
    }

    #[test]
    fn check_in_without_auth_fails() {
        let (env, _admin, client) = setup();
        let ana = Address::generate(&env);
        assert!(client.try_check_in(&ana).is_err());
        assert_eq!(client.total(), 0);
    }

    #[test]
    fn upgrade_without_admin_auth_fails() {
        let (env, _admin, client) = setup();
        let hash = BytesN::from_array(&env, &[0u8; 32]);
        assert!(client.try_upgrade(&hash).is_err());
    }
}

#[cfg(test)]
extern crate std;
