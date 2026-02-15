<?php
// Koneksi ke database
require_once 'config/database.php';

// Ambil data gesture dari database
$gesture_query = "SELECT * FROM gestures ORDER BY name ASC";
$gesture_result = $conn->query($gesture_query);
$gestures = [];
if ($gesture_result->num_rows > 0) {
    while ($row = $gesture_result->fetch_assoc()) {
        $gestures[] = $row;
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ASTA KANDA 🪄</title>
    
    <!-- Tailwind CSS -->
    <script src="https://cdn.tailwindcss.com"></script>
    
    <!-- TensorFlow.js & KNN -->
    <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs"></script>
    <script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/knn-classifier"></script>

    <!-- MediaPipe Hands -->
    <script src="https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/@mediapipe/control_utils/control_utils.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/hands.js" crossorigin="anonymous"></script>

    <!-- Google Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600&display=swap" rel="stylesheet">
    
    <!-- Confetti -->
    <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js"></script>

    <!-- Font Awesome untuk icon -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">

    <!-- CSS Kustom -->
    <link rel="stylesheet" href="css/style.css">
</head>
<body class="text-slate-800 min-h-screen flex flex-col items-center p-3 md:p-6 lg:p-8 select-none">

    <!-- Header -->
    <header class="text-center mb-4 md:mb-6 mt-2 relative z-10 w-full max-w-4xl" id="main-header">
        <h1 class="text-3xl sm:text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500 drop-shadow-sm mb-1 md:mb-2 leading-tight">
            🪄 ASTA KANDA
        </h1>
        <p class="text-slate-500 text-sm md:text-lg">Belajar Bahasa Isyarat & Bermain!</p>
    </header>

    <!-- Mode Switcher -->
    <div class="bg-white p-1.5 md:p-2 rounded-full shadow-lg flex items-center gap-2 mb-6 md:mb-8 border-2 border-slate-100 max-w-full overflow-x-auto w-full md:w-auto" id="nav-bar">
        <button id="mode-train-btn" onclick="switchMode('train')" class="flex-1 px-4 md:px-6 py-2 rounded-full font-bold transition-all bg-purple-100 text-purple-600 shadow-sm text-xs md:text-base whitespace-nowrap">
            🎓 Belajar
        </button>
        <button id="mode-practice-btn" onclick="switchMode('practice')" class="flex-1 px-4 md:px-6 py-2 rounded-full font-bold transition-all text-slate-400 hover:bg-slate-50 text-xs md:text-base whitespace-nowrap">
            ✨ Ujian
        </button>
        <button id="mode-game-btn" onclick="switchMode('game_hub')" class="flex-1 px-4 md:px-6 py-2 rounded-full font-bold transition-all text-slate-400 hover:bg-slate-50 text-xs md:text-base whitespace-nowrap">
            🐍 Game
        </button>
        <button id="mode-history-btn" onclick="switchMode('history')" class="flex-1 px-4 md:px-6 py-2 rounded-full font-bold transition-all text-slate-400 hover:bg-slate-50 text-xs md:text-base whitespace-nowrap">
            📋 Riwayat
        </button>
    </div>

    <!-- Notifikasi Data Kosong -->
    <div id="notification-overlay" class="notification-overlay"></div>
    <div id="empty-data-notification">
        <div class="text-7xl mb-4 animate-bounce">📚</div>
        <h3 class="text-2xl font-bold text-purple-700 mb-2">Belum Ada Data!</h3>
        <p class="text-slate-600 mb-6">Yuk latih dulu gestur tanganmu di mode <span class="font-bold text-purple-600">Belajar</span> minimal 1 gerakan.</p>
        <button onclick="closeNotificationAndGoToTrain()" class="bg-gradient-to-r from-purple-600 to-pink-500 text-white px-8 py-3 rounded-full font-bold hover:shadow-lg transition-all transform hover:scale-105">
            🚀 Mulai Belajar
        </button>
    </div>

    <!-- Loading Screen -->
    <div id="loading-screen" class="fixed inset-0 bg-white/95 z-50 flex flex-col items-center justify-center p-4 text-center">
        <div class="animate-spin rounded-full h-12 w-12 md:h-16 md:w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
        <h2 class="text-xl md:text-2xl font-bold text-purple-600">Menyiapkan ASTA KANDA...</h2>
        <p class="text-slate-500 text-sm md:text-base">Memuat MediaPipe & Database</p>
    </div>

    <!-- Modal Konfirmasi -->
    <div id="confirm-modal" class="fixed inset-0 bg-black/60 z-[100] hidden items-center justify-center backdrop-blur-sm opacity-0 p-4">
        <div class="modal-content bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl text-center relative overflow-hidden">
            <div class="absolute top-0 left-0 w-full h-3 bg-red-400"></div>
            <div class="text-5xl md:text-6xl mb-4 animate-bounce" id="confirm-icon">🗑️</div>
            <h3 class="text-xl md:text-2xl font-bold text-slate-800 mb-2" id="confirm-title">Konfirmasi</h3>
            <div class="flex gap-3 justify-center">
                <button onclick="closeModal('confirm-modal')" class="flex-1 px-4 py-2 rounded-xl font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors">Batal</button>
                <button id="confirm-action-btn" class="flex-1 px-4 py-2 rounded-xl font-bold bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-200 transition-colors">Ya</button>
            </div>
        </div>
    </div>

    <!-- Modal Detail Ujian -->
    <div id="exam-detail-modal" class="fixed inset-0 bg-black/60 z-[120] hidden items-center justify-center backdrop-blur-sm opacity-0 p-4">
        <div class="modal-content bg-white rounded-3xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button onclick="closeModal('exam-detail-modal')" class="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-2xl font-bold">✕</button>
            <h3 class="text-2xl font-bold text-slate-800 mb-4 flex items-center gap-2">📋 Detail Hasil Ujian</h3>
            
            <div id="exam-detail-content" class="space-y-4">
                <!-- Konten akan diisi oleh JavaScript -->
            </div>
            
            <div class="mt-6 flex justify-end">
                <button onclick="closeModal('exam-detail-modal')" class="px-6 py-2 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 transition-colors">
                    Tutup
                </button>
            </div>
        </div>
    </div>

    <!-- Game Over Modal (tetap sama) -->
    <div id="reward-modal" class="fixed inset-0 bg-black/80 z-[130] hidden items-center justify-center backdrop-blur-md opacity-0 p-4">
        <!-- ... konten game over modal tetap sama ... -->
        <div class="modal-content bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl text-center relative border-4 border-yellow-400">
            <div class="text-4xl font-bold text-slate-800 mb-2">Game Over!</div>
            <div class="text-slate-500 mb-4" id="final-score-display">Skor/Sisa Nyawa: <span id="final-score" class="font-bold text-purple-600 text-xl">0</span></div>
            <div class="bg-slate-100 rounded-xl p-4 mb-4">
                <div class="text-xs uppercase font-bold text-slate-400 mb-2 tracking-widest">Hadiah Ditemukan</div>
                <div id="reward-display" class="py-4"></div>
            </div>
            <div class="flex flex-col gap-2">
                <button id="btn-replay" class="w-full px-6 py-3 rounded-xl font-bold bg-purple-600 text-white hover:bg-purple-700 shadow-lg transition-transform active:scale-95">Main Lagi</button>
                <button id="btn-main-menu" class="w-full px-6 py-2 rounded-xl font-bold text-slate-500 hover:bg-slate-100 border border-slate-200">Kembali ke Menu Utama</button>
            </div>
        </div>
    </div>

    <!-- Modal Input Nama Ujian -->
    <div id="exam-name-modal" class="fixed inset-0 bg-black/60 z-[140] hidden items-center justify-center backdrop-blur-sm opacity-0 p-4">
        <div class="modal-content bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 class="text-2xl font-bold text-slate-800 mb-4 text-center">📝 Masukkan Nama</h3>
            <p class="text-slate-500 text-sm mb-4 text-center">Nama akan tersimpan di riwayat ujian</p>
            <input type="text" id="exam-student-name" placeholder="Contoh: Ahmad" class="w-full border-2 border-slate-200 rounded-xl px-4 py-3 mb-4 focus:border-purple-500 outline-none transition-all">
            <div class="flex gap-3">
                <button onclick="closeModal('exam-name-modal')" class="flex-1 px-4 py-3 rounded-xl font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors">Batal</button>
                <button onclick="startExamWithName()" class="flex-1 px-4 py-3 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 text-white hover:shadow-lg transition-all">Mulai Ujian</button>
            </div>
        </div>
    </div>

    <!-- Skin Shop Modal (tetap sama) -->
    <div id="skin-modal" class="fixed inset-0 bg-black/60 z-[110] hidden items-center justify-center backdrop-blur-sm opacity-0 p-4">
        <!-- ... konten skin modal tetap sama ... -->
        <div class="modal-content bg-white rounded-3xl p-6 w-full max-w-2xl h-[80vh] flex flex-col shadow-2xl relative">
            <button onclick="closeModal('skin-modal')" class="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-2xl font-bold">✕</button>
            <h3 class="text-2xl font-bold text-slate-800 mb-4 flex items-center gap-2">🎒 Tas Petualang</h3>
            <div class="flex gap-2 mb-4 border-b border-slate-100 pb-2">
                <button onclick="switchTab('skins')" id="tab-skins" class="px-4 py-2 rounded-lg font-bold bg-purple-100 text-purple-700">Skin Ular</button>
                <button onclick="switchTab('gifts')" id="tab-gifts" class="px-4 py-2 rounded-lg font-bold text-slate-400 hover:bg-slate-50">Koleksi Hadiah</button>
            </div>
            <div id="content-skins" class="overflow-y-auto custom-scroll flex-1 grid grid-cols-2 md:grid-cols-3 gap-3 p-1"></div>
            <div id="content-gifts" class="overflow-y-auto custom-scroll flex-1 grid grid-cols-3 md:grid-cols-4 gap-3 p-1 hidden"></div>
        </div>
    </div>

    <!-- Main Layout -->
    <main class="w-full max-w-7xl relative">
        
        <!-- SECTION: CAMERA & FEEDBACK -->
        <div id="shared-layout" class="layout-grid">
            
            <!-- KIRI: Camera (40%) -->
            <div class="left-column" id="camera-container-normal">
                <div class="camera-wrapper" id="main-camera-wrapper">
                    <video id="input_video" autoplay playsinline></video>
                    <canvas id="output_canvas"></canvas>
                    <div id="hand-status" class="absolute bottom-3 right-3 bg-black/50 text-white px-3 py-1 rounded-full text-[10px] font-bold backdrop-blur-sm z-10">✋ Mencari Tangan...</div>
                </div>

                <!-- INFO DETEKSI (MODE BELAJAR) -->
                <div class="bg-white p-4 md:p-6 rounded-3xl shadow-xl border-b-8 border-purple-200 text-center relative overflow-hidden transition-colors mt-4" id="result-box">
                    <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500"></div>
                    <h3 class="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1" id="result-title">Info Deteksi</h3>
                    <div id="result-text" class="text-4xl md:text-5xl font-bold text-slate-800 min-h-[60px] flex items-center justify-center gap-2"><span>📷</span></div>
                    <div id="result-label" class="text-base md:text-lg font-bold text-purple-600 mt-1 min-h-[1.5rem]">Siap Belajar</div>
                    <div id="confidence-meter" class="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden w-full max-w-xs mx-auto">
                        <div id="confidence-bar" class="h-full bg-slate-300 w-0 transition-all duration-300"></div>
                    </div>
                </div>
            </div>

            <!-- KANAN: Controls (60%) -->
            <div class="right-column" id="controls-container">
                
                <!-- MODE: TRAINING -->
                <div id="section-train" class="mode-section active-mode bg-white p-4 md:p-6 rounded-3xl shadow-lg border-2 border-purple-100">
                    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3">
                        <h2 class="text-xl md:text-2xl font-bold text-purple-700 flex items-center gap-2">📚 Buku Mantra</h2>
                        <div class="flex gap-2 w-full sm:w-auto">
                            <input type="text" id="new-class-input" placeholder="Kata baru..." class="border-2 border-slate-200 rounded-xl px-3 py-2 w-full sm:w-40 focus:border-purple-500 outline-none transition-all text-sm">
                            <button onclick="addNewClass()" class="bg-purple-600 text-white px-3 py-2 rounded-xl font-bold hover:bg-purple-700 active:scale-95 transition-all whitespace-nowrap shadow-md shadow-purple-200 text-sm">+ Tambah</button>
                        </div>
                    </div>
                    <p class="text-slate-500 text-xs mb-4 bg-purple-50 p-3 rounded-lg border border-purple-100">💡 <b>Cara:</b> Tahan tombol di bawah sambil melakukan gestur. Klik (x) untuk hapus. <br><b>Tips:</b> Latih minimal 1 gerakan. Sistem akan menolak jika bentuk tangan berbeda jauh.</p>
                    <div id="training-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 md:gap-3 overflow-y-auto custom-scroll pr-1 max-h-[400px]"></div>
                    <div class="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center">
                        <span class="text-xs text-slate-400" id="total-classes">Total: 0 Mantra</span>
                        <button onclick="confirmResetAll()" class="text-red-400 text-xs hover:text-red-600 px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-colors">🗑️ Reset Semua</button>
                    </div>
                </div>

                <!-- MODE: PRACTICE (DIPERBARUI DENGAN COUNTDOWN) -->
                <div id="section-practice" class="mode-section hidden-mode">
                    
                    <!-- SOAL UJIAN DENGAN COUNTDOWN -->
                    <div class="exam-question-box">
                        <div class="text-sm uppercase tracking-wider mb-2 opacity-90 flex items-center justify-center gap-2">
                            <span>🎯 SOAL UJIAN</span>
                            <span class="stats-badge" id="exam-score-display">0 ✓</span>
                        </div>
                        
                        <!-- Timer Countdown -->
                        <div class="flex justify-center items-center gap-4 mb-4">
                            <div class="bg-white/20 rounded-2xl px-4 py-2 backdrop-blur-sm">
                                <span class="text-sm opacity-75">Waktu</span>
                                <div id="exam-timer" class="text-3xl font-mono font-bold">05:00</div>
                            </div>
                            <div class="bg-white/20 rounded-2xl px-4 py-2 backdrop-blur-sm">
                                <span class="text-sm opacity-75">Soal</span>
                                <div id="exam-progress" class="text-3xl font-mono font-bold">0/10</div>
                            </div>
                        </div>
                        
                        <div id="exam-question" class="text-6xl md:text-7xl font-bold mb-2 drop-shadow-lg">?</div>
                        <div class="text-sm opacity-90">Tunjukkan gestur ini dengan tanganmu</div>
                    </div>

                    <!-- HASIL UJIAN -->
                    <div class="bg-white p-4 md:p-6 rounded-3xl shadow-xl border-b-8 border-blue-200 text-center relative overflow-hidden transition-colors mt-4" id="practice-panel">
                        <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-teal-400"></div>
                        <h3 class="text-slate-400 text-xs font-bold uppercase tracking-wider mb-3">Hasil Ujian</h3>
                        
                        <div class="w-full bg-gradient-to-br from-slate-50 to-white border-2 border-slate-200 rounded-2xl p-6 md:p-8 text-center shadow-sm relative overflow-hidden group hover:border-purple-300 transition-colors mb-4">
                            <div class="absolute top-0 left-0 w-full h-1 bg-slate-200 group-hover:bg-blue-400 transition-colors"></div>
                            <div class="text-xs text-slate-400 uppercase font-bold tracking-widest mb-3">Tanganmu Terdeteksi</div>
                            <div id="practice-status" class="text-5xl md:text-6xl font-bold text-slate-800 tracking-wide break-words min-h-[80px] flex items-center justify-center">...</div>
                            <div id="practice-confidence" class="text-sm font-semibold text-slate-400 mt-4 bg-slate-100 inline-block px-4 py-1.5 rounded-full">Yakin: 0%</div>
                        </div>
                        
                        <!-- FEEDBACK JAWABAN -->
                        <div id="answer-feedback" class="w-full hidden p-4 rounded-xl text-white font-bold mb-4 transition-all">
                            <div class="flex items-center justify-center gap-3">
                                <span id="feedback-icon" class="text-2xl"></span>
                                <span id="feedback-text" class="text-lg"></span>
                            </div>
                        </div>
                        
                        <!-- STATISTIK UJIAN -->
                        <div class="grid grid-cols-3 gap-2 mb-4">
                            <div class="bg-green-50 p-2 rounded-xl">
                                <div class="text-xs text-green-600">Benar</div>
                                <div id="exam-correct" class="text-2xl font-bold text-green-700">0</div>
                            </div>
                            <div class="bg-red-50 p-2 rounded-xl">
                                <div class="text-xs text-red-600">Salah</div>
                                <div id="exam-wrong" class="text-2xl font-bold text-red-700">0</div>
                            </div>
                            <div class="bg-blue-50 p-2 rounded-xl">
                                <div class="text-xs text-blue-600">Nilai</div>
                                <div id="exam-final-score" class="text-2xl font-bold text-blue-700">0</div>
                            </div>
                        </div>
                        
                        <!-- SKOR & SOAL BARU -->
                        <div class="flex items-center justify-between gap-4">
                            <div class="bg-purple-50 px-4 py-2 rounded-xl flex items-center gap-2">
                                <span class="text-purple-700 font-bold">📊 Skor:</span>
                                <span id="exam-score" class="text-2xl font-bold text-purple-600">0</span>
                            </div>
                            <button onclick="generateNewExamQuestion()" class="bg-gradient-to-r from-blue-500 to-teal-500 text-white px-4 py-2 rounded-xl font-bold hover:shadow-lg transition-all flex items-center gap-2">
                                🔄 Soal Baru
                            </button>
                        </div>
                    </div>
                    
                    <!-- TOMBOL MULAI UJIAN -->
                    <button onclick="showExamNameModal()" class="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:shadow-lg transition-all flex items-center justify-center gap-2 group mt-4 text-lg">
                        <span class="group-hover:scale-110 transition-transform">🎯</span> Mulai Ujian Resmi
                    </button>
                    
                    <!-- KEMBALI -->
                    <button onclick="switchMode('train')" class="w-full px-6 py-3 bg-white text-slate-500 border-2 border-slate-200 rounded-xl font-bold hover:bg-slate-50 hover:text-slate-700 transition-all shadow-sm flex items-center justify-center gap-2 group mt-4">
                        <span class="group-hover:-translate-x-1 transition-transform">⬅️</span> Kembali ke Mode Belajar
                    </button>
                </div>

                <!-- MODE: HISTORY (RIWAYAT UJIAN) -->
                <div id="section-history" class="mode-section hidden-mode bg-white p-4 md:p-6 rounded-3xl shadow-lg border-2 border-purple-100">
                    <h2 class="text-xl md:text-2xl font-bold text-purple-700 mb-4 flex items-center gap-2">📋 Riwayat Ujian</h2>
                    
                    <!-- Search Box -->
                    <div class="mb-4 flex gap-2">
                        <input type="text" id="search-history" placeholder="Cari nama atau tanggal..." class="flex-1 border-2 border-slate-200 rounded-xl px-4 py-2 focus:border-purple-500 outline-none transition-all">
                        <button onclick="loadExamHistory()" class="bg-purple-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-purple-700 transition-colors">
                            <i class="fas fa-search"></i>
                        </button>
                    </div>
                    
                    <!-- Tabel Riwayat -->
                    <div class="overflow-x-auto custom-scroll">
                        <table class="w-full text-sm">
                            <thead class="bg-purple-50 text-purple-700">
                                <tr>
                                    <th class="p-2 text-left">Nama</th>
                                    <th class="p-2 text-left">Tanggal</th>
                                    <th class="p-2 text-center">Benar</th>
                                    <th class="p-2 text-center">Salah</th>
                                    <th class="p-2 text-center">Nilai</th>
                                    <th class="p-2 text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody id="history-table-body">
                                <tr>
                                    <td colspan="6" class="text-center py-8 text-slate-400">
                                        <i class="fas fa-spinner fa-spin text-2xl"></i> Memuat data...
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    
                    <!-- Pagination -->
                    <div class="mt-4 flex items-center justify-between">
                        <div class="text-xs text-slate-400" id="pagination-info"></div>
                        <div class="flex gap-2" id="pagination-buttons"></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- SECTION: GAME HUB (tetap sama) -->
        <div id="section-game" class="hidden-mode w-full h-[85vh] relative bg-slate-800 rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-700 flex flex-col">
            <!-- ... konten game hub tetap sama ... -->
            <div id="game-hub" class="absolute inset-0 z-40 bg-slate-900 flex flex-col items-center justify-center text-center p-4">
                <h2 class="text-3xl md:text-5xl font-bold text-white mb-8 font-[Fredoka]">🎮 Pilih Permainan</h2>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button onclick="selectGame('snake')" class="bg-gradient-to-br from-green-500 to-green-700 p-6 rounded-3xl w-64 md:w-72 shadow-2xl hover:scale-105 transition-transform group relative overflow-hidden border-4 border-green-400 pop-btn">
                        <div class="text-6xl mb-4 group-hover:rotate-12 transition-transform">🐍</div>
                        <h3 class="text-2xl font-bold text-white mb-1">Apple Snake</h3>
                        <p class="text-green-100 text-xs">Jawab kuis gestur untuk memakan apel!</p>
                        <div class="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-1 rounded-bl-xl">POPULER</div>
                    </button>
                    
                    <button onclick="selectGame('ladders')" class="bg-gradient-to-br from-blue-500 to-indigo-700 p-6 rounded-3xl w-64 md:w-72 shadow-2xl hover:scale-105 transition-transform group relative overflow-hidden border-4 border-blue-400 pop-btn">
                        <div class="text-6xl mb-4 group-hover:-rotate-12 transition-transform">🎲</div>
                        <h3 class="text-2xl font-bold text-white mb-1">Ular Tangga</h3>
                        <p class="text-blue-100 text-xs">Main sendiri atau sama teman!</p>
                        <div class="absolute top-0 right-0 bg-pink-400 text-white text-[10px] font-bold px-2 py-1 rounded-bl-xl">BARU</div>
                    </button>
                </div>
            </div>

            <!-- Snake Difficulty -->
            <div id="game-difficulty-menu" class="absolute inset-0 z-30 bg-slate-900/95 flex flex-col items-center justify-center text-white p-4 hidden">
                <button onclick="backToHub()" class="absolute top-4 left-4 text-slate-400 hover:text-white flex items-center gap-1 text-sm">⬅ Kembali</button>
                <h2 class="text-4xl md:text-5xl font-bold text-green-400 mb-2 font-[Fredoka] tracking-wider">LEVEL KESULITAN</h2>
                <div class="grid grid-cols-2 gap-4 mb-8 w-full max-w-sm">
                    <button onclick="startGame('easy')" class="bg-green-600 hover:bg-green-500 p-4 rounded-2xl font-bold transition-transform active:scale-95 shadow-lg border-b-4 border-green-800">Mudah</button>
                    <button onclick="startGame('medium')" class="bg-yellow-600 hover:bg-yellow-500 p-4 rounded-2xl font-bold transition-transform active:scale-95 shadow-lg border-b-4 border-yellow-800">Lumayan</button>
                    <button onclick="startGame('fast')" class="bg-orange-600 hover:bg-orange-500 p-4 rounded-2xl font-bold transition-transform active:scale-95 shadow-lg border-b-4 border-orange-800">Cepat</button>
                    <button onclick="startGame('insane')" class="bg-red-600 hover:bg-red-500 p-4 rounded-2xl font-bold transition-transform active:scale-95 shadow-lg border-b-4 border-red-800">Kilat</button>
                </div>
                <button onclick="openSkinShop()" class="flex items-center gap-2 text-slate-300 hover:text-white bg-slate-800 px-6 py-2 rounded-full border border-slate-700"><span>🎒</span> Tas & Skin</button>
            </div>

            <!-- Ladders Player Count -->
            <div id="ladders-menu" class="absolute inset-0 z-30 bg-slate-900/95 flex flex-col items-center justify-center text-white p-4 hidden">
                <button onclick="backToHub()" class="absolute top-4 left-4 text-slate-400 hover:text-white flex items-center gap-1 text-sm bg-slate-800 px-3 py-1 rounded-full">⬅ Kembali</button>
                <div class="mb-6 flex items-center gap-3">
                    <span class="text-5xl animate-bounce">🎲</span>
                    <h2 class="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300 font-[Fredoka] tracking-wider drop-shadow-sm">PEMAIN</h2>
                </div>
                <div class="grid grid-cols-2 md:grid-cols-2 gap-3 mb-4 w-full max-w-2xl px-4">
                    <button onclick="startLaddersGame(1)" class="pop-btn bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 p-4 rounded-3xl font-bold border-2 border-blue-400 relative overflow-hidden group"><div class="text-4xl mb-1">👤</div><div class="text-xl">1 Pemain</div><div class="text-[10px] bg-black/30 rounded-full px-2 py-0.5 mt-1 inline-block">Ada Nyawa ❤️</div></button>
                    <button onclick="startLaddersGame(2)" class="pop-btn bg-gradient-to-b from-purple-500 to-purple-700 hover:from-purple-400 hover:to-purple-600 p-4 rounded-3xl font-bold border-2 border-purple-400 relative overflow-hidden group"><div class="text-4xl mb-1">👥</div><div class="text-xl">2 Pemain</div></button>
                    <button onclick="startLaddersGame(3)" class="pop-btn bg-gradient-to-b from-pink-500 to-pink-700 hover:from-pink-400 hover:to-pink-600 p-4 rounded-3xl font-bold border-2 border-pink-400 relative overflow-hidden group"><div class="text-4xl mb-1">👪</div><div class="text-xl">3 Pemain</div></button>
                    <button onclick="startLaddersGame(4)" class="pop-btn bg-gradient-to-b from-orange-500 to-orange-700 hover:from-orange-400 hover:to-orange-600 p-4 rounded-3xl font-bold border-2 border-orange-400 relative overflow-hidden group"><div class="text-4xl mb-1">👨‍👩‍👧‍👦</div><div class="text-xl">4 Pemain</div></button>
                    <button onclick="startLaddersGame(5)" class="pop-btn bg-gradient-to-b from-teal-500 to-teal-700 hover:from-teal-400 hover:to-teal-600 p-4 rounded-3xl font-bold border-2 border-teal-400 relative overflow-hidden group md:col-span-2 md:w-1/2 md:mx-auto"><div class="text-4xl mb-1">🖐️</div><div class="text-xl">5 Pemain</div></button>
                </div>
            </div>

            <!-- Gameplay Area -->
            <div id="game-play-area" class="w-full h-full flex flex-col md:flex-row hidden">
                <div class="flex-1 relative bg-[#334155] p-2 flex flex-col items-center justify-center">
                    <div id="game-container-border" class="w-full h-full relative overflow-hidden shadow-inner">
                        <canvas id="game-canvas"></canvas>
                        <div id="ladders-overlay-ui" class="absolute inset-0 hidden flex-col items-center justify-center ladders-overlay text-white p-6 text-center z-20"></div>
                    </div>
                </div>
                <div class="w-full md:w-64 bg-slate-900 border-l border-slate-700 flex flex-col p-4 gap-4 z-20 shadow-xl">
                    <div id="game-camera-slot" class="w-full aspect-video bg-black/50 rounded-xl overflow-hidden border-2 border-slate-600 relative"></div>
                    <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center">
                        <div class="text-[10px] text-slate-400 uppercase font-bold tracking-widest mb-1">SOAL GESTUR</div>
                        <div id="game-question" class="text-2xl font-bold text-yellow-400 break-words">?</div>
                    </div>
                    <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center flex items-center justify-center gap-2">
                        <span class="text-2xl" id="hud-icon">🍎</span>
                        <div>
                            <div class="text-[10px] text-slate-400 uppercase font-bold tracking-widest text-left" id="hud-label">SKOR</div>
                            <div class="text-2xl font-bold text-white text-left" id="game-score">0</div>
                        </div>
                    </div>
                    <div class="mt-auto text-center">
                        <button onclick="exitGame()" class="text-xs text-slate-500 hover:text-slate-300 underline">Keluar Game</button>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <!-- JavaScript Utama -->
    <script src="js/script.js"></script>
</body>
</html>