<?php
/**
 * MEMA T14 smoke-test bootstrap — shared helpers.
 * Usage: require_once __DIR__ . '/bootstrap.php';
 */

declare(strict_types=1);

define('MEMA_TESTS_ROOT', __DIR__);
define('MEMA_PROJECT_ROOT', dirname(__DIR__));

/** @var array<int,array{0:string,1:string,2:string}> */
$GLOBALS['mema_test_results'] = [];

function t_ok(string $suite, string $name): void
{
    $GLOBALS['mema_test_results'][] = [$suite, $name, 'PASS'];
}

function t_fail(string $suite, string $name, string $detail = ''): void
{
    $label = $detail !== '' ? $name . ' — ' . $detail : $name;
    $GLOBALS['mema_test_results'][] = [$suite, $label, 'FAIL'];
}

function t_file(string $suite, string $rel): bool
{
    $f = MEMA_PROJECT_ROOT . '/' . ltrim($rel, '/');
    if (is_file($f)) {
        t_ok($suite, 'file exists: ' . $rel);
        return true;
    }
    t_fail($suite, 'file exists: ' . $rel, 'missing');
    return false;
}

function t_contains(string $suite, string $name, string $haystack, string $needle): void
{
    if (str_contains($haystack, $needle)) {
        t_ok($suite, $name);
    } else {
        t_fail($suite, $name, 'missing `' . $needle . '`');
    }
}

function t_not_contains(string $suite, string $name, string $haystack, string $needle): void
{
    if (!str_contains($haystack, $needle)) {
        t_ok($suite, $name);
    } else {
        t_fail($suite, $name, 'forbidden `' . $needle . '` found');
    }
}

function t_summary(): array
{
    $pass = 0;
    $fail = 0;
    foreach ($GLOBALS['mema_test_results'] as $r) {
        if ($r[2] === 'PASS') {
            $pass++;
        } else {
            $fail++;
        }
    }
    return ['pass' => $pass, 'fail' => $fail, 'rows' => $GLOBALS['mema_test_results']];
}

function t_render_cli(): int
{
    $s = t_summary();
    foreach ($s['rows'] as $r) {
        $mark = $r[2] === 'PASS' ? '[PASS]' : '[FAIL]';
        echo $mark . ' [' . $r[0] . '] ' . $r[1] . PHP_EOL;
    }
    echo PHP_EOL . 'PASS: ' . $s['pass'] . '  FAIL: ' . $s['fail'] . PHP_EOL;
    return $s['fail'] === 0 ? 0 : 1;
}
