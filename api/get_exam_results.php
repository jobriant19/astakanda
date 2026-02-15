<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once '../config/database.php';

$conn = $GLOBALS['conn'];

// Ambil parameter filter
$page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
$limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
$search = isset($_GET['search']) ? $_GET['search'] : '';
$offset = ($page - 1) * $limit;

// Query untuk mendapatkan total data
$count_sql = "SELECT COUNT(*) as total FROM exam_results";
if ($search) {
    $count_sql .= " WHERE student_name LIKE '%$search%' OR exam_date LIKE '%$search%'";
}
$count_result = $conn->query($count_sql);
$total_row = $count_result->fetch_assoc();
$total_data = $total_row['total'];
$total_pages = ceil($total_data / $limit);

// Query untuk mendapatkan data dengan pagination
$sql = "SELECT id, student_name, exam_date, total_questions, correct_answers, wrong_answers, score, duration FROM exam_results";
if ($search) {
    $sql .= " WHERE student_name LIKE '%$search%' OR exam_date LIKE '%$search%'";
}
$sql .= " ORDER BY exam_date DESC LIMIT $offset, $limit";

$result = $conn->query($sql);
$data = [];

if ($result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $row['exam_date'] = date('d/m/Y H:i', strtotime($row['exam_date']));
        $row['duration_formatted'] = floor($row['duration'] / 60) . ' menit ' . ($row['duration'] % 60) . ' detik';
        $data[] = $row;
    }
}

echo json_encode([
    'success' => true,
    'data' => $data,
    'pagination' => [
        'current_page' => $page,
        'total_pages' => $total_pages,
        'total_data' => $total_data,
        'per_page' => $limit
    ]
]);

$conn->close();
?>