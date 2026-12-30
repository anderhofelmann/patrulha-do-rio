<?php
/* Patrulha do Rio — guarda na conta os ajustes do jogo e o resultado de cada partida. Copyright (C) 2026 Anderson Höfelmann — GPL-3.0-or-later */
require __DIR__ . '/lib.php'; pl_post_only(); pl_session(); pl_check_csrf();
if (empty($_SESSION['email'])) pl_json(['error' => 'Entre na sua conta.'], 401);
$in = pl_input(); $act = (string)($in['action'] ?? '');
$res = pl_with_user($_SESSION['email'], function (array &$u) use ($in, $act) {
    $u['stats'] = array_merge(pl_empty_stats(), is_array($u['stats'] ?? null) ? $u['stats'] : []);
    if (!isset($u['kv']) || !is_array($u['kv'])) $u['kv'] = [];
    switch ($act) {
        case 'kv': {   // vários itens de uma vez: {items: {chave: texto | null}}
            $items = $in['items'] ?? null; if (!is_array($items) || count($items) > 20) return ['error' => 'Dados inválidos.'];
            foreach ($items as $k => $v) {
                $k = (string)$k; if (!pl_valid_key($k)) return ['error' => 'Item inválido.'];
                if ($v === null) { unset($u['kv'][$k]); continue; }
                if (!is_string($v) || strlen($v) > PL_MAX_VALUE) return ['error' => 'Item grande demais.'];
                $u['kv'][$k] = $v;
            }
            if (strlen(json_encode($u['kv'])) > PL_MAX_USER) return ['error' => 'A conta chegou ao limite de espaço.'];
            return ['ok' => true];
        }
        case 'result': {   // fim de partida
            $st = &$u['stats']; $now = time();
            if ($now - (int)$st['last_result_at'] < 10) return ['error' => 'Resultado repetido.'];
            $score = (int)($in['score'] ?? -1); $sec = (int)($in['section'] ?? 0); $kills = (int)($in['kills'] ?? -1);
            $dams = (int)($in['dams'] ?? -1); $ref = (int)($in['refuels'] ?? -1); $secs = (int)($in['seconds'] ?? -1);
            if ($sec < 1 || $sec > 500 || $dams < 0 || $dams > $sec || $kills < 0 || $kills > 60 * $sec || $ref < 0 || $ref > 60 * $sec || $secs < 0 || $secs > 6 * 3600) return ['error' => 'Resultado inválido.'];
            if ($score < 0 || $score > pl_max_score($sec)) return ['error' => 'Pontuação fora do possível.'];
            $st['games']++; $st['last_result_at'] = $now; $st['total_score'] += $score; $st['kills'] += $kills; $st['dams'] += $dams; $st['refuels'] += $ref; $st['seconds'] += $secs;
            $novo = $score > (int)$st['best_score']; if ($novo) $st['best_score'] = $score;
            if ($sec > (int)$st['best_section']) $st['best_section'] = $sec;
            return ['ok' => true, 'stats' => $st, 'record' => $novo];
        }
        case 'name': {
            $n = pl_clean_name((string)($in['name'] ?? '')); if (pl_len($n) < 2) return ['error' => 'Informe o seu nome (mínimo 2 letras).'];
            $u['name'] = $n; return ['ok' => true, 'name' => $n];
        }
    }
    return ['error' => 'Ação inválida.'];
});
if ($res === null) pl_json(['error' => 'Falha ao acessar a sua conta.'], 500);
pl_json($res, isset($res['error']) ? 422 : 200);
