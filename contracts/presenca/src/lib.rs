//! Presença v2: check-in com pontos, migração de schema e upgrade in-place controlado pelo admin.
//!
//! Esquema v1 (deployado em produção na testnet, NÃO renomear estas chaves):
//! - instance   `Admin`              -> Address
//! - instance   `Total`              -> u32
//! - persistent `Checkins(Address)`  -> u32
//!
//! Esquema v2 (novo):
//! - instance   `Stats`              -> Stats { total, schema: 2 }
//! - instance   `SchemaVersion`      -> u32 (2 depois do `migrate()`)
//! - persistent `AttendeeV2(Address)`-> Attendee { checkins, points, last_ledger }
//!
//! Estratégia (expand/contract):
//! - `migrate()` (admin, idempotente) converte o estado global `Total` -> `Stats`.
//! - Dados por participante migram de forma preguiçosa: leituras derivam de `Checkins` quando
//!   `AttendeeV2` ainda não existe, e a primeira escrita grava `AttendeeV2`.
//!   Não dá para iterar o storage em Soroban, então migração em lote não é possível.
//! - Durante a janela de transição a v2 continua gravando as chaves v1 (`Total`, `Checkins`).
//!   Assim um rollback de código para a v1 (RUNBOOK.md, cenário C) não perde dados.
//!   Remover as chaves v1 fica para uma v3, depois que a v2 estiver estável.
#![no_std]

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, Address, BytesN, Env};

const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_THRESHOLD: u32 = 30 * DAY_IN_LEDGERS;
const TTL_EXTEND_TO: u32 = 60 * DAY_IN_LEDGERS;

pub const SCHEMA_V2: u32 = 2;
pub const POINTS_PER_CHECKIN: u32 = 10;

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    // v1
    Admin,
    Total,
    Checkins(Address),
    // v2
    Stats,
    SchemaVersion,
    AttendeeV2(Address),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Attendee {
    pub checkins: u32,
    pub points: u32,
    /// Ledger do último check-in feito na v2 (0 = dado ainda só no formato v1).
    pub last_ledger: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Stats {
    pub total: u32,
    pub schema: u32,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
    /// O WASM v2 já está ativo, mas o admin ainda não rodou `migrate()`.
    NotMigrated = 2,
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

fn schema_of(env: &Env) -> u32 {
    env.storage()
        .instance()
        .get(&DataKey::SchemaVersion)
        .unwrap_or(1)
}

fn require_migrated(env: &Env) -> Result<(), Error> {
    if schema_of(env) >= SCHEMA_V2 {
        Ok(())
    } else {
        Err(Error::NotMigrated)
    }
}

fn legacy_total(env: &Env) -> u32 {
    env.storage().instance().get(&DataKey::Total).unwrap_or(0)
}

/// Lê o participante no formato v2, convertendo do v1 em memória quando preciso.
fn load_attendee(env: &Env, who: &Address) -> Attendee {
    if let Some(a) = env
        .storage()
        .persistent()
        .get::<_, Attendee>(&DataKey::AttendeeV2(who.clone()))
    {
        return a;
    }
    let legacy: u32 = env
        .storage()
        .persistent()
        .get(&DataKey::Checkins(who.clone()))
        .unwrap_or(0);
    Attendee {
        checkins: legacy,
        points: legacy * POINTS_PER_CHECKIN,
        last_ledger: 0,
    }
}

#[contractimpl]
impl Presenca {
    /// Só roda em deploy novo. Num upgrade in-place o construtor NÃO é chamado.
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Total, &0u32);
        env.storage().instance().set(
            &DataKey::Stats,
            &Stats {
                total: 0,
                schema: SCHEMA_V2,
            },
        );
        env.storage()
            .instance()
            .set(&DataKey::SchemaVersion, &SCHEMA_V2);
        bump_instance(&env);
    }

    /// Migração do estado global v1 -> v2. Só admin. Idempotente: a segunda chamada não grava nada.
    /// Retorna a versão de schema resultante.
    pub fn migrate(env: Env) -> Result<u32, Error> {
        read_admin(&env)?.require_auth();
        if schema_of(&env) >= SCHEMA_V2 {
            return Ok(SCHEMA_V2);
        }
        let stats = Stats {
            total: legacy_total(&env),
            schema: SCHEMA_V2,
        };
        env.storage().instance().set(&DataKey::Stats, &stats);
        env.storage()
            .instance()
            .set(&DataKey::SchemaVersion, &SCHEMA_V2);
        bump_instance(&env);
        Ok(SCHEMA_V2)
    }

    /// Registra um check-in (assinado pelo participante). Bloqueado até o `migrate()`.
    /// Retorna os check-ins do participante após a chamada (mesma semântica da v1).
    pub fn check_in(env: Env, attendee: Address) -> Result<u32, Error> {
        attendee.require_auth();
        require_migrated(&env)?;

        let mut a = load_attendee(&env, &attendee);
        a.checkins += 1;
        a.points += POINTS_PER_CHECKIN;
        a.last_ledger = env.ledger().sequence();

        let v2_key = DataKey::AttendeeV2(attendee.clone());
        let v1_key = DataKey::Checkins(attendee);
        let p = env.storage().persistent();
        p.set(&v2_key, &a);
        p.extend_ttl(&v2_key, TTL_THRESHOLD, TTL_EXTEND_TO);
        // Escrita dupla na chave v1 (janela de transição, ver topo do arquivo).
        p.set(&v1_key, &a.checkins);
        p.extend_ttl(&v1_key, TTL_THRESHOLD, TTL_EXTEND_TO);

        let mut stats: Stats = env.storage().instance().get(&DataKey::Stats).unwrap_or(Stats {
            total: legacy_total(&env),
            schema: SCHEMA_V2,
        });
        stats.total += 1;
        env.storage().instance().set(&DataKey::Stats, &stats);
        env.storage().instance().set(&DataKey::Total, &stats.total);
        bump_instance(&env);

        Ok(a.checkins)
    }

    /// Visão v2 do participante. Bloqueada até o `migrate()`.
    pub fn attendee(env: Env, attendee: Address) -> Result<Attendee, Error> {
        require_migrated(&env)?;
        Ok(load_attendee(&env, &attendee))
    }

    /// Mantida da v1 (compatibilidade de interface). Funciona antes e depois do `migrate()`.
    pub fn checkins(env: Env, attendee: Address) -> u32 {
        load_attendee(&env, &attendee).checkins
    }

    /// Mantida da v1. Funciona antes e depois do `migrate()`.
    pub fn total(env: Env) -> u32 {
        env.storage()
            .instance()
            .get::<_, Stats>(&DataKey::Stats)
            .map(|s| s.total)
            .unwrap_or_else(|| legacy_total(&env))
    }

    /// 1 enquanto o `migrate()` não rodou, 2 depois.
    pub fn schema_version(env: Env) -> u32 {
        schema_of(&env)
    }

    pub fn admin(env: Env) -> Result<Address, Error> {
        read_admin(&env)
    }

    pub fn version() -> u32 {
        2
    }

    /// Igual à v1: só admin, parâmetro `new_wasm_hash` (nome esperado pelo `ctg upgrade`).
    pub fn upgrade(env: Env, new_wasm_hash: BytesN<32>) -> Result<(), Error> {
        read_admin(&env)?.require_auth();
        env.deployer().update_current_contract_wasm(new_wasm_hash);
        Ok(())
    }
}

#[cfg(test)]
extern crate std;

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::Address as _;

    /// WASM da v1 exatamente como está na testnet (sha256 c32f1077...).
    mod v1 {
        soroban_sdk::contractimport!(file = "../../fixtures/presenca_v1.wasm");
    }

    /// Simula um contrato que rodou a v1 e acabou de receber o WASM v2:
    /// chaves v1 preenchidas, sem `Stats` nem `SchemaVersion`.
    fn upgraded_from_v1(checkins: &[(u32, &Address)], admin: &Address, env: &Env) -> Address {
        let id = env.register(Presenca, (admin.clone(),));
        env.as_contract(&id, || {
            let s = env.storage();
            s.instance().remove(&DataKey::Stats);
            s.instance().remove(&DataKey::SchemaVersion);
            let mut total = 0;
            for (n, who) in checkins {
                s.persistent().set(&DataKey::Checkins((*who).clone()), n);
                total += n;
            }
            s.instance().set(&DataKey::Total, &total);
        });
        id
    }

    #[test]
    fn v2_keys_decode_real_v1_storage() {
        // Roda o WASM v1 de verdade e lê o storage dele com as chaves da v2.
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let ana = Address::generate(&env);
        let bia = Address::generate(&env);
        let id = env.register(v1::WASM, (admin.clone(),));
        let old = v1::Client::new(&env, &id);
        old.check_in(&ana);
        old.check_in(&ana);
        old.check_in(&bia);
        assert_eq!(old.version(), 1);

        env.as_contract(&id, || {
            let s = env.storage();
            assert_eq!(s.instance().get::<_, Address>(&DataKey::Admin), Some(admin.clone()));
            assert_eq!(s.instance().get::<_, u32>(&DataKey::Total), Some(3));
            assert_eq!(s.persistent().get::<_, u32>(&DataKey::Checkins(ana.clone())), Some(2));
            assert_eq!(s.persistent().get::<_, u32>(&DataKey::Checkins(bia.clone())), Some(1));
            assert!(!s.instance().has(&DataKey::SchemaVersion));
        });
    }

    #[test]
    fn before_migrate_reads_work_and_writes_are_blocked() {
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let ana = Address::generate(&env);
        let id = upgraded_from_v1(&[(2, &ana)], &admin, &env);
        let c = PresencaClient::new(&env, &id);

        assert_eq!(c.version(), 2);
        assert_eq!(c.schema_version(), 1);
        assert_eq!(c.total(), 2);
        assert_eq!(c.checkins(&ana), 2);
        assert_eq!(c.try_check_in(&ana), Err(Ok(Error::NotMigrated)));
        assert_eq!(c.try_attendee(&ana), Err(Ok(Error::NotMigrated)));
    }

    #[test]
    fn migrate_preserves_v1_data_and_is_idempotent() {
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let ana = Address::generate(&env);
        let bia = Address::generate(&env);
        let id = upgraded_from_v1(&[(3, &ana), (1, &bia)], &admin, &env);
        let c = PresencaClient::new(&env, &id);

        assert_eq!(c.migrate(), 2);
        assert_eq!(c.schema_version(), 2);
        assert_eq!(c.total(), 4);
        assert_eq!(
            c.attendee(&ana),
            Attendee { checkins: 3, points: 30, last_ledger: 0 }
        );
        assert_eq!(c.checkins(&bia), 1);

        // Segunda chamada: nada muda.
        assert_eq!(c.migrate(), 2);
        assert_eq!(c.total(), 4);
        assert_eq!(c.attendee(&ana).points, 30);
    }

    #[test]
    fn lazy_migration_on_first_write_and_dual_write_of_v1_keys() {
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let ana = Address::generate(&env);
        let id = upgraded_from_v1(&[(3, &ana)], &admin, &env);
        let c = PresencaClient::new(&env, &id);
        c.migrate();

        assert_eq!(c.check_in(&ana), 4);
        let a = c.attendee(&ana);
        assert_eq!(a.checkins, 4);
        assert_eq!(a.points, 40);
        assert_eq!(a.last_ledger, env.ledger().sequence());
        assert_eq!(c.total(), 4);

        // Chaves v1 continuam corretas (rollback seguro).
        env.as_contract(&id, || {
            let s = env.storage();
            assert_eq!(s.persistent().get::<_, u32>(&DataKey::Checkins(ana.clone())), Some(4));
            assert_eq!(s.instance().get::<_, u32>(&DataKey::Total), Some(4));
            assert!(s.persistent().has(&DataKey::AttendeeV2(ana.clone())));
        });
    }

    #[test]
    fn new_attendee_after_migrate() {
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let id = upgraded_from_v1(&[], &admin, &env);
        let c = PresencaClient::new(&env, &id);
        c.migrate();
        let carla = Address::generate(&env);
        assert_eq!(c.check_in(&carla), 1);
        assert_eq!(c.attendee(&carla).points, 10);
        assert_eq!(c.total(), 1);
    }

    #[test]
    fn fresh_deploy_of_v2_is_already_migrated() {
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let id = env.register(Presenca, (admin.clone(),));
        let c = PresencaClient::new(&env, &id);
        assert_eq!(c.schema_version(), 2);
        assert_eq!(c.check_in(&admin), 1);
    }

    #[test]
    fn migrate_and_upgrade_require_admin() {
        let env = Env::default();
        let admin = Address::generate(&env);
        let id = upgraded_from_v1(&[], &admin, &env);
        let c = PresencaClient::new(&env, &id);
        assert!(c.try_migrate().is_err());
        assert!(c.try_upgrade(&BytesN::from_array(&env, &[0u8; 32])).is_err());
        assert_eq!(c.schema_version(), 1);
    }

    #[test]
    fn check_in_without_auth_fails() {
        let env = Env::default();
        let admin = Address::generate(&env);
        let id = env.register(Presenca, (admin.clone(),));
        let c = PresencaClient::new(&env, &id);
        assert!(c.try_check_in(&Address::generate(&env)).is_err());
        assert_eq!(c.total(), 0);
    }
}
