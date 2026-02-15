<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';

// Mengambil data POST
$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'Data tidak valid']);
    exit;
}

$conn = $GLOBALS['conn'];

// Mulai transaksi
$conn->begin_transaction();

try {
    // Insert ke tabel exam_results
    $stmt = $conn->prepare("
        INSERT INTO exam_results (student_name, exam_date, total_questions, correct_answers, wrong_answers, score, duration, details) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $student_name = $data['student_name'];
    $exam_date = $data['exam_date'];
    $total_questions = $data['total_questions'];
    $correct_answers = $data['correct_answers'];
    $wrong_answers = $data['wrong_answers'];
    $score = $data['score'];
    $duration = $data['duration'];
    $details = json_encode($data['details']);
    
    $stmt->bind_param(
        "ssiiiiis", 
        $student_name, 
        $exam_date, 
        $total_questions, 
        $correct_answers, 
        $wrong_answers, 
        $score, 
        $duration, 
        $details
    );
    
    $stmt->execute();
    $exam_id = $conn->insert_id;
    
    // Insert detail jawaban ke tabel exam_details
    if (isset($data['answers']) && is_array($data['answers'])) {
        $detail_stmt = $conn->prepare("
            INSERT INTO exam_details (exam_id, question_text, user_answer, is_correct, confidence) 
            VALUES (?, ?, ?, ?, ?)
        ");
        
        foreach ($data['answers'] as $answer) {
            $detail_stmt->bind_param(
                "issii",
                $exam_id,
                $answer['question'],
                $answer['answer'],
                $answer['is_correct'],
                $answer['confidence']
            );
            $detail_stmt->execute();
        }
        $detail_stmt->close();
    }
    
    // Commit transaksi
    $conn->commit();
    
    echo json_encode([
        'success' => true, 
        'message' => 'Hasil ujian berhasil disimpan',
        'exam_id' => $exam_id
    ]);
    
} catch (Exception $e) {
    // Rollback jika terjadi error
    $conn->rollback();
    echo json_encode(['success' => false, 'message' => 'Gagal menyimpan: ' . $e->getMessage()]);
}

$stmt->close();
$conn->close();
?>