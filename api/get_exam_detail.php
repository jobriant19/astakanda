<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once '../config/database.php';

$conn = $GLOBALS['conn'];

// Ambil ID dari parameter
$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

if ($id <= 0) {
    echo json_encode(['success' => false, 'message' => 'ID tidak valid']);
    exit;
}

// Ambil data utama ujian
$sql = "SELECT * FROM exam_results WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode(['success' => false, 'message' => 'Data tidak ditemukan']);
    exit;
}

$exam_data = $result->fetch_assoc();

// Ambil detail jawaban
$detail_sql = "SELECT * FROM exam_details WHERE exam_id = ? ORDER BY id";
$detail_stmt = $conn->prepare($detail_sql);
$detail_stmt->bind_param("i", $id);
$detail_stmt->execute();
$detail_result = $detail_stmt->get_result();

$details = [];
while ($row = $detail_result->fetch_assoc()) {
    $details[] = $row;
}

$exam_data['details'] = $details;
$exam_data['exam_date_formatted'] = date('d F Y H:i', strtotime($exam_data['exam_date']));

echo json_encode([
    'success' => true,
    'data' => $exam_data
]);

$stmt->close();
$detail_stmt->close();
$conn->close();
?>