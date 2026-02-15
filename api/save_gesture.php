<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';

$conn = $GLOBALS['conn'];
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    // Menyimpan gesture baru atau update sample
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        echo json_encode(['success' => false, 'message' => 'Data tidak valid']);
        exit;
    }
    
    $id = $data['id'];
    $name = $data['name'];
    $sample_count = $data['sample_count'];
    $sample_data = isset($data['sample_data']) ? json_encode($data['sample_data']) : '';
    
    // Cek apakah gesture sudah ada
    $check = $conn->prepare("SELECT id FROM gestures WHERE id = ? OR name = ?");
    $check->bind_param("ss", $id, $name);
    $check->execute();
    $check_result = $check->get_result();
    
    if ($check_result->num_rows > 0) {
        // Update data yang ada
        $row = $check_result->fetch_assoc();
        $existing_id = $row['id'];
        
        $stmt = $conn->prepare("UPDATE gestures SET sample_count = ?, sample_data = ? WHERE id = ?");
        $stmt->bind_param("iss", $sample_count, $sample_data, $existing_id);
        
        if ($stmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'Gesture berhasil diperbarui', 'id' => $existing_id]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Gagal memperbarui gesture: ' . $conn->error]);
        }
        $stmt->close();
    } else {
        // Insert gesture baru
        $stmt = $conn->prepare("INSERT INTO gestures (id, name, sample_count, sample_data) VALUES (?, ?, ?, ?)");
        $stmt->bind_param("ssis", $id, $name, $sample_count, $sample_data);
        
        if ($stmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'Gesture berhasil disimpan', 'id' => $id]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Gagal menyimpan gesture: ' . $conn->error]);
        }
        $stmt->close();
    }
    
    $check->close();
    
} elseif ($method === 'DELETE') {
    // Menghapus gesture
    $id = isset($_GET['id']) ? $_GET['id'] : '';
    
    if (empty($id)) {
        echo json_encode(['success' => false, 'message' => 'ID tidak valid']);
        exit;
    }
    
    $stmt = $conn->prepare("DELETE FROM gestures WHERE id = ?");
    $stmt->bind_param("s", $id);
    
    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode(['success' => true, 'message' => 'Gesture berhasil dihapus']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Gesture tidak ditemukan']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Gagal menghapus gesture: ' . $conn->error]);
    }
    $stmt->close();
    
} elseif ($method === 'GET') {
    // Mengambil semua gesture
    if (isset($_GET['action']) && $_GET['action'] === 'get_all') {
        $result = $conn->query("SELECT id, name, sample_count FROM gestures ORDER BY name ASC");
        $gestures = [];
        
        while ($row = $result->fetch_assoc()) {
            $gestures[] = $row;
        }
        
        echo json_encode(['success' => true, 'data' => $gestures]);
    }
}

$conn->close();
?>