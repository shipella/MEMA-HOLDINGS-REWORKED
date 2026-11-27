<?php /** MEMA base controller — vanilla, DI config, PDO handle. */
declare(strict_types=1);
class BaseController {
    protected array $config;
    protected ?PDO $db;
    public function __construct(array $config) {
        $this->config = $config;
        $this->db = function_exists('mema_pdo') ? mema_pdo($config) : null;
    }
    protected function view(string $name, array $data = []): array {
        return [$name, $data];
    }
}
