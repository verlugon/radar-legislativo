#!/usr/bin/env bash
# =============================================================================
# backup_bancos.sh — pg_dump diário dos bancos do portfólio (SPEC V3, seção 23.4)
#
# Lê bancos.conf (uma linha por banco:  <contêiner> <usuário> <banco>) e grava
#   $BACKUP_DIR/<banco>/<banco>_<AAAAMMDD_HHMM>.dump   (formato custom, -Fc)
# Retenção: $RETENCAO_DIARIA dias; aos domingos uma cópia vai para semanal/
# (mantidas $RETENCAO_SEMANAS semanas).
#
# Cópia externa opcional, em ~/.config/radar-legislativo/backup.env:
#   RCLONE_DESTINO=gdrive:BackUpVPS/Radar_Legislativo   pasta só deste projeto
#   BACKUP_SENHA_ARQ=<arquivo com a frase>              guarde uma cópia da frase FORA do servidor
# Sai do servidor apenas um pacote cifrado com os dumps desta execução (só os bancos de bancos.conf, nada de
# outros projetos). No destino ficam $RETENCAO_DRIVE dias; os mais antigos são apagados de vez.
# Abrir:  openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass file:frase -in pacote.tar.enc | tar -x
#
# O dump roda dentro do contêiner, conectando em 127.0.0.1 (autenticação local do
# Supabase), com o próprio dono do banco: não precisa de senha nem de superusuário.
#
# Cron sugerido (crontab do seu usuário na VPS, o mesmo de $USER):
#   0 3 * * * /opt/portfolio/radar-legislativo/infra/vps/backup_bancos.sh
# =============================================================================
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONF="${CONF:-$DIR/bancos.conf}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/postgres}"
RETENCAO_DIARIA="${RETENCAO_DIARIA:-7}"
RETENCAO_SEMANAS="${RETENCAO_SEMANAS:-4}"
LOG="${LOG:-$BACKUP_DIR/backup.log}"
CONFIG="${CONFIG:-$HOME/.config/radar-legislativo/backup.env}"
# shellcheck source=/dev/null
[ -r "$CONFIG" ] && . "$CONFIG"
RCLONE_DESTINO="${RCLONE_DESTINO:-}"
RETENCAO_DRIVE="${RETENCAO_DRIVE:-14}"

mkdir -p "$BACKUP_DIR" || { echo "sem permissão em $BACKUP_DIR"; exit 2; }
umask 077
log() { printf '%s %s\n' "$(date -Is)" "$*" | tee -a "$LOG"; }

[ -r "$CONF" ] || { log "ERRO bancos.conf não encontrado: $CONF"; exit 2; }

falhas=0
novos=()                      # dumps desta execução, relativos a $BACKUP_DIR (vão para o pacote externo)
carimbo=$(date +%Y%m%d_%H%M)
while read -r conteiner usuario banco _; do
  [[ -z "${conteiner:-}" || "$conteiner" == \#* ]] && continue
  destino="$BACKUP_DIR/$banco"; mkdir -p "$destino/semanal"
  arquivo="$destino/${banco}_${carimbo}.dump"
  if docker exec "$conteiner" pg_dump -h 127.0.0.1 -U "$usuario" -d "$banco" -Fc </dev/null > "$arquivo.tmp" \
     && [ -s "$arquivo.tmp" ]; then
    mv "$arquivo.tmp" "$arquivo"
    log "OK $banco $(du -h "$arquivo" | cut -f1) $arquivo"
    novos+=("$banco/$(basename "$arquivo")")
    [ "$(date +%u)" = "7" ] && cp "$arquivo" "$destino/semanal/"
  else
    rm -f "$arquivo.tmp"; falhas=$((falhas + 1))
    log "ERRO falha no dump de $banco (contêiner $conteiner, usuário $usuario)"
    continue
  fi
  find "$destino" -maxdepth 1 -name "${banco}_*.dump" -mtime +"$RETENCAO_DIARIA" -delete
  find "$destino/semanal" -name "${banco}_*.dump" -mtime +$((RETENCAO_SEMANAS * 7)) -delete
done < "$CONF"

if [ -n "$RCLONE_DESTINO" ]; then
  externo="$BACKUP_DIR/externo_radar"; pacote="$externo/radar_${carimbo}.tar.enc"
  if [ -z "${BACKUP_SENHA_ARQ:-}" ] || [ ! -r "$BACKUP_SENHA_ARQ" ]; then
    log "ERRO cópia externa: sem a frase (defina BACKUP_SENHA_ARQ); nada é enviado em claro"; falhas=$((falhas + 1))
  elif [ "${#novos[@]}" -eq 0 ]; then
    log "ERRO cópia externa: nenhum dump novo para enviar"; falhas=$((falhas + 1))
  elif ! command -v rclone >/dev/null; then
    log "ERRO cópia externa: rclone não instalado"; falhas=$((falhas + 1))
  else
    mkdir -p "$externo"
    if ! tar -C "$BACKUP_DIR" -cf - "${novos[@]}" \
         | openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass "file:$BACKUP_SENHA_ARQ" -out "$pacote"; then
      rm -f "$pacote"; falhas=$((falhas + 1)); log "ERRO pacote cifrado"
    elif rclone copy "$pacote" "$RCLONE_DESTINO"; then
      log "OK cópia externa para $RCLONE_DESTINO"
      # a limpeza só roda depois de um envio bem-sucedido
      rclone delete "$RCLONE_DESTINO" --min-age "${RETENCAO_DRIVE}d" --include "radar_*.tar.enc" --drive-use-trash=false \
        || { log "ERRO limpeza das cópias antigas no destino"; falhas=$((falhas + 1)); }
    else
      log "ERRO cópia externa"; falhas=$((falhas + 1))
    fi
    find "$externo" -name "radar_*.tar.enc" -mtime +0 -delete       # os dumps já ficam no servidor
  fi
fi

[ "$falhas" -eq 0 ] && log "backup concluído sem falhas" || log "backup concluído com $falhas falha(s)"
exit "$falhas"
