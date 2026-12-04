<?php
/**
 * Same-origin proxy for the Bulgarian Trade Register (Търговски регистър).
 *
 * The register sends no CORS headers, so the browser cannot call it directly.
 * The front end requests `<VITE_EIK_LOOKUP_URL>?eik=<ЕИК>`, e.g.
 *
 *   GET /egovbg/api/employer-lookup.php?eik=175187632
 *
 * which is forwarded to https://portal.registryagency.bg/CR/api/Deeds/<ЕИК>.
 * Only the company name is returned, as {"companyName": "..."}. An unknown ЕИК
 * is answered with 200 and an empty body.
 */

const UPSTREAM = 'https://portal.registryagency.bg/CR/api/Deeds/';

// The only site allowed to use this proxy.
const ALLOWED_HOST = 'boyan.io';

function fail(int $status, string $message): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Whether the browser says this request comes from a page on ALLOWED_HOST.
 *
 * No CORS headers are ever sent, so other sites cannot read the response from
 * a browser. This check additionally refuses their requests outright. It cannot
 * stop non-browser clients (curl, scripts), which can forge these headers.
 */
function isSameOrigin(): bool
{
    $fetchSite = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? null;
    if ($fetchSite !== null && $fetchSite !== 'same-origin') {
        return false;
    }

    // Browsers send Origin on cross-origin requests and Referer on most others.
    foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $header) {
        if (isset($_SERVER[$header])) {
            return parse_url($_SERVER[$header], PHP_URL_HOST) === ALLOWED_HOST;
        }
    }

    // Same-origin GETs may carry neither header; trust Fetch Metadata then.
    return $fetchSite === 'same-origin';
}

if (!isSameOrigin()) {
    fail(403, 'Forbidden');
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    fail(405, 'Method not allowed');
}

$eik = $_GET['eik'] ?? '';
if (!is_string($eik)) {
    fail(400, 'Invalid ЕИК');
}

// The register is keyed by the 9-digit ЕИК of the company itself.
if (!preg_match('/^\d{9}(\d{4})?$/', $eik)) {
    fail(400, 'Invalid ЕИК');
}
$eik = substr($eik, 0, 9);

$ch = curl_init(UPSTREAM . $eik);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    // Without Accept-Language: bg the register transliterates the legal form (ЕАД → EAD).
    CURLOPT_HTTPHEADER => ['Accept: application/json', 'Accept-Language: bg'],
]);
$body = curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
$error = curl_error($ch);

if ($body === false) {
    error_log("EIK lookup failed for $eik: $error");
    fail(502, 'Trade Register is unreachable');
}

if ($status !== 200) {
    fail($status ?: 502, 'Trade Register lookup failed');
}

$deed = $body === '' ? null : json_decode($body, true);
$companyName = is_array($deed) ? ($deed['companyName'] ?? null) : null;

http_response_code(200);
header('Content-Type: application/json; charset=utf-8');
// Company names rarely change; let browsers/CDNs reuse answers briefly.
header('Cache-Control: public, max-age=3600');
if (is_string($companyName) && $companyName !== '') {
    echo json_encode(['companyName' => $companyName], JSON_UNESCAPED_UNICODE);
}
