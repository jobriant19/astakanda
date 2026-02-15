<?php
// Konfigurasi koneksi database MySQL
$host = 'localhost';
$username = 'root';
$password = '';
$database = 'asta_kanda';

// Membuat koneksi
$conn = new mysqli($host, $username, $password, $database);

// Cek koneksi
if ($conn->connect_error) {
    die("Koneksi gagal: " . $conn->connect_error);
}

// Set charset ke UTF-8
$conn->set_charset("utf8");

// Buat tabel gestures
$create_table = "CREATE TABLE IF NOT EXISTS gestures (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    sample_count INT DEFAULT 0,
    sample_data LONGTEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)";

if (!$conn->query($create_table)) {
    die("Error creating table: " . $conn->error);
}

// Mengembalikan objek koneksi
return $conn;
?>