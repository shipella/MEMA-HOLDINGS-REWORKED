<?php /** MEMA <head> partial — SEO + social, vanilla CSS. */ ?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= e(($title ?? MEMA_APP_NAME) . ' — ' . ($subtitle ?? 'Vodacom Business Partner')) ?></title>
<meta name="description" content="<?= e($metaDescription ?? 'MEMA Holdings — Vodacom Business Partner: FWA & SME internet, M2M, Lipa Till, M-Kulima, VodaFibre across Tanzania.') ?>">
<link rel="icon" href="<?= e(mema_url('/images/LOGO.png')) ?>">
<link rel="stylesheet" href="<?= e(mema_asset('site.css')) ?>">
</head>
<body>
<a class="skip-link" href="#mema-main">Skip to content</a>
