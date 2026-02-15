-- Membuat database
CREATE DATABASE IF NOT EXISTS asta_kanda;
USE asta_kanda;

-- Tabel untuk menyimpan hasil ujian
CREATE TABLE IF NOT EXISTS exam_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_name VARCHAR(100) NOT NULL,
    exam_date DATETIME NOT NULL,
    total_questions INT NOT NULL,
    correct_answers INT NOT NULL,
    wrong_answers INT NOT NULL,
    score INT NOT NULL,
    duration INT NOT NULL, -- dalam detik
    details TEXT, -- menyimpan detail jawaban dalam format JSON
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel untuk menyimpan detail jawaban per soal
CREATE TABLE IF NOT EXISTS exam_details (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exam_id INT NOT NULL,
    question_text VARCHAR(50) NOT NULL,
    user_answer VARCHAR(50) NOT NULL,
    is_correct BOOLEAN NOT NULL,
    confidence INT,
    FOREIGN KEY (exam_id) REFERENCES exam_results(id) ON DELETE CASCADE
);