<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';

$conn = $GLOBALS['conn'];

// Hapus semua data gesture
if ($conn->query("DELETE FROM gestures")) {
    // Reset auto increment
    $conn->query("ALTER TABLE gestures AUTO_INCREMENT = 1");
    echo json_encode(['success' => true, 'message' => 'Semua gesture berhasil dihapus']);
} else {
    echo json_encode(['success' => false, 'message' => 'Gagal menghapus semua gesture: ' . $conn->error]);
}

$conn->close();
?>