<?php
// Reçoit les remarques du site et les transmet par e-mail.
declare(strict_types=1);

const DESTINATAIRE   = 'lionel26nm@gmail.com';
const MAX_PAR_HEURE  = 20;   // envois acceptés par visiteur et par heure
const MAX_REMARQUES  = 30;   // remarques acceptées dans un même envoi

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function repondre(int $code, bool $ok, string $message = ''): never
{
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

/** Nettoie un texte : encodage valide, sans caractères de contrôle, longueur limitée. */
function texte(mixed $v, int $max, bool $uneLigne = false): string
{
    $v = is_string($v) ? $v : '';
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
    if ($uneLigne) {
        $v = preg_replace('/[\r\n\t]+/u', ' ', $v) ?? '';
    }
    preg_match('/^.{0,' . $max . '}/us', trim($v), $m);
    return $m[0] ?? '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    repondre(405, false, 'Méthode non autorisée.');
}
$origine = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origine !== '' && parse_url($origine, PHP_URL_HOST) !== strtok($_SERVER['HTTP_HOST'] ?? '', ':')) {
    repondre(403, false, 'Origine refusée.');
}
$brut = file_get_contents('php://input', false, null, 0, 200000);
$d = json_decode($brut ?: '', true);
if (!is_array($d)) {
    repondre(400, false, 'Données illisibles.');
}
if (!empty($d['site_web'])) {      // champ piège rempli par un robot
    repondre(200, true);
}

$nom = texte($d['nom'] ?? '', 80, true);
$courriel = filter_var(texte($d['courriel'] ?? '', 120, true), FILTER_VALIDATE_EMAIL) ?: '';
$remarques = array_slice(is_array($d['remarques'] ?? null) ? $d['remarques'] : [], 0, MAX_REMARQUES);
if ($nom === '' || !$remarques) {
    repondre(422, false, 'Nom ou remarque manquant.');
}

// Limite d'envois par adresse IP
$fichier = sys_get_temp_dir() . '/angremad_' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
$envois = array_filter(explode(',', (string) @file_get_contents($fichier)), fn($t) => (int) $t > time() - 3600);
if (count($envois) >= MAX_PAR_HEURE) {
    repondre(429, false, 'Trop d’envois. Réessayez dans une heure.');
}

$types = ['Correction', 'Ajout', 'Suppression', 'Question'];
$lignes = ['Remarques sur le projet ANGREMAD-COPP', "De : $nom" . ($courriel ? " ($courriel)" : ''), 'Reçues le ' . date('d/m/Y à H:i'), ''];
$n = 0;
foreach ($remarques as $r) {
    if (!is_array($r) || ($t = texte($r['texte'] ?? '', 3000)) === '') {
        continue;
    }
    $n++;
    $type = in_array($r['type'] ?? '', $types, true) ? $r['type'] : 'Correction';
    $lignes[] = "$n. $type, section « " . texte($r['section'] ?? '', 120, true) . ' »';
    if (($p = texte($r['passage'] ?? '', 600)) !== '') {
        $lignes[] = "Passage : « $p »";
    }
    $lignes[] = $t;
    $lignes[] = '';
}
if ($n === 0) {
    repondre(422, false, 'Remarque vide.');
}

$hote = preg_replace('/[^a-z0-9.\-]/i', '', strtok($_SERVER['HTTP_HOST'] ?? 'localhost', ':'));
$hote = preg_replace('/^www\./i', '', $hote);
$entetes = [
    'From' => "ANGREMAD-COPP <ne-pas-repondre@$hote>",
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64',
];
if ($courriel) {
    $entetes['Reply-To'] = $courriel;
}
$sujet = "Modifications ANGREMAD-COPP, $nom";
$sujet = function_exists('mb_encode_mimeheader')
    ? mb_encode_mimeheader($sujet, 'UTF-8', 'B', "\r\n")
    : '=?UTF-8?B?' . base64_encode($sujet) . '?=';
$corps = chunk_split(base64_encode(implode("\r\n", $lignes)));

if (!mail(DESTINATAIRE, $sujet, $corps, $entetes)) {
    repondre(502, false, 'Le serveur n’a pas pu envoyer le message.');
}
$envois[] = time();
@file_put_contents($fichier, implode(',', $envois), LOCK_EX);
repondre(200, true);
