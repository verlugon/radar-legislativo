"""Atualização do mart das execuções ao finalizar uma execução (painel de Operação)."""

from contextlib import contextmanager

from radar.run_context import atualizar_mart_operacao


class _Conexao:
    def __init__(self, existe: bool, falhar: bool):
        self.existe, self.falhar, self.comandos = existe, falhar, []

    def execute(self, comando):
        sql = str(comando)
        self.comandos.append(sql)
        if sql.startswith("SELECT to_regclass"):
            return type(
                "R", (), {"scalar": lambda _: "gold.mart_operacao" if self.existe else None}
            )()
        if self.falhar:
            raise RuntimeError("refresh falhou")
        return None


class _Engine:
    def __init__(self, conexao: _Conexao):
        self.conexao = conexao

    @contextmanager
    def begin(self):
        yield self.conexao


def test_atualiza_o_mart_quando_ele_existe():
    c = _Conexao(existe=True, falhar=False)
    atualizar_mart_operacao(_Engine(c))
    assert any("REFRESH MATERIALIZED VIEW CONCURRENTLY gold.mart_operacao" in s for s in c.comandos)


def test_sem_mart_nao_faz_nada():
    c = _Conexao(existe=False, falhar=False)
    atualizar_mart_operacao(_Engine(c))
    assert not any("REFRESH" in s for s in c.comandos)


def test_falha_no_refresh_nao_derruba_a_execucao(caplog):
    c = _Conexao(existe=True, falhar=True)
    atualizar_mart_operacao(_Engine(c))  # não levanta
    assert "mart_operacao" in caplog.text
