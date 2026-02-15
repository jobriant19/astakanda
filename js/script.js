// ============================================
// ASTA KANDA - UTAMA
// ============================================

// ============================================
// VARIABEL GLOBAL
// ============================================
let CLASSES = [];
let classifier;
let currentMode = 'train';
let trainingInterval = null;
let detectedHands = [];
let lastSpeakTime = 0;
let previousLabel = "";
let isTraining = false;
let activeGameType = 'none'; 
let activeTimeouts = []; 

// Variabel untuk stabilitas
let lastLandmarks = null;

// Variabel untuk Ujian
let examScore = 0;
let examCorrect = 0;
let examWrong = 0;
let currentExamQuestion = null;
let lastAnswerCorrect = false;
let answerFeedbackTimeout = null;
let examTimer = null;
let examTimeLeft = 300; // 5 menit = 300 detik
let examTotalQuestions = 10;
let examCurrentQuestionIndex = 0;
let examQuestions = [];
let examAnswers = [];
let examIsRunning = false;
let examStudentName = '';
let examStartTime = null;

// Variabel Snake & Ladders (tetap sama)
let snake = [];
let apple = {x:0, y:0};
let obstacles = [];
let direction = {x:1, y:0};
let gridSize = 20;
let tileCountX = 20;
let tileCountY = 20;
let gameScore = 0;
let gameSpeed = 150;
let lastGameTime = 0;
let currentQuestion = null;
let isAppleEdible = false;
let appleEdibleTimer = 0; 
let gameDifficulty = 'medium';

let laddersPlayers = [];
let currentPlayerIndex = 0;
let laddersBoard = [];
let laddersSnakes = [];
let laddersLadders = [];
let laddersLives = 5;
let laddersState = 'ROLL'; 
let diceValue = 1;
let laddersAnimStartTime = 0;
let laddersTargetPos = 0;
let laddersStartNode = null;
let laddersEndNode = null;

let unlockedGifts = JSON.parse(localStorage.getItem('unlockedGifts')) || [];
let unlockedSkins = JSON.parse(localStorage.getItem('unlockedSkins')) || ['default'];
let currentSkin = localStorage.getItem('currentSkin') || 'default';

const GIFTS = [
    {id: 'candy', name: 'Permen', rarity: 'common', icon: '🍬'},
    {id: 'cookie', name: 'Kue', rarity: 'common', icon: '🍪'},
    {id: 'potion', name: 'Ramuan', rarity: 'rare', icon: '🧪'},
    {id: 'map', name: 'Peta Harta', rarity: 'rare', icon: '🗺️'},
    {id: 'ring', name: 'Cincin Emas', rarity: 'epic', icon: '💍'},
    {id: 'gem', name: 'Kristal', rarity: 'epic', icon: '💎'},
    {id: 'crown', name: 'Mahkota Raja', rarity: 'legendary', icon: '👑'},
    {id: 'trophy', name: 'Piala Dunia', rarity: 'legendary', icon: '🏆'}
];

const SKINS = [
    {id: 'default', name: 'Ular Hijau', color1: '#4ade80', color2: '#22c55e', req: 0},
    {id: 'blue', name: 'Ular Laut', color1: '#60a5fa', color2: '#2563eb', req: 5},
    {id: 'pink', name: 'Ular Pinky', color1: '#f472b6', color2: '#db2777', req: 15},
    {id: 'gold', name: 'Ular Sultan', color1: '#fbbf24', color2: '#d97706', req: 30},
    {id: 'dark', name: 'Ular Ninja', color1: '#94a3b8', color2: '#475569', req: 50}
];

const PLAYER_COLORS = ['#EF4444', '#3B82F6', '#EC4899', '#F59E0B', '#14B8A6'];

// Elemen DOM
const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const loadingScreen = document.getElementById('loading-screen');
const handStatus = document.getElementById('hand-status');

// ============================================
// FUNGSI UTILITY
// ============================================
function setGameTimeout(fn, delay) {
    const id = setTimeout(fn, delay);
    activeTimeouts.push(id);
    return id;
}

function clearAllTimeouts() {
    activeTimeouts.forEach(id => clearTimeout(id));
    activeTimeouts = [];
}

// ============================================
// FUNGSI DATABASE (API CALLS)
// ============================================

// Fungsi untuk menyimpan hasil ujian ke database
async function saveExamResultToDatabase() {
    if (!examStudentName) {
        examStudentName = 'Anonim';
    }
    
    const examData = {
        student_name: examStudentName,
        exam_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
        total_questions: examQuestions.length,
        correct_answers: examCorrect,
        wrong_answers: examWrong,
        score: examScore,
        duration: 300 - examTimeLeft, // Waktu yang digunakan
        answers: examAnswers,
        details: examAnswers // Untuk backup
    };
    
    try {
        const response = await fetch('api/save_exam_result.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(examData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            console.log('Hasil ujian tersimpan:', result);
            // Tampilkan notifikasi sukses
            showNotification('✅ Hasil ujian tersimpan!', 'success');
        } else {
            console.error('Gagal menyimpan:', result.message);
            showNotification('❌ Gagal menyimpan hasil', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('❌ Gagal terhubung ke database', 'error');
    }
}

// Fungsi untuk memuat riwayat ujian
async function loadExamHistory(page = 1) {
    const search = document.getElementById('search-history')?.value || '';
    const tbody = document.getElementById('history-table-body');
    
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-slate-400"><i class="fas fa-spinner fa-spin text-2xl"></i> Memuat data...</td></tr>';
    
    try {
        const response = await fetch(`api/get_exam_results.php?page=${page}&limit=10&search=${encodeURIComponent(search)}`);
        const result = await response.json();
        
        if (result.success && result.data.length > 0) {
            let html = '';
            result.data.forEach(item => {
                html += `
                    <tr class="hover:bg-slate-50">
                        <td class="p-2 font-medium">${escapeHtml(item.student_name)}</td>
                        <td class="p-2 text-slate-500">${item.exam_date}</td>
                        <td class="p-2 text-center text-green-600 font-bold">${item.correct_answers}</td>
                        <td class="p-2 text-center text-red-600 font-bold">${item.wrong_answers}</td>
                        <td class="p-2 text-center text-purple-600 font-bold">${item.score}</td>
                        <td class="p-2 text-center">
                            <button onclick="viewExamDetail(${item.id})" class="action-btn view"><i class="fas fa-eye"></i></button>
                            <button onclick="confirmDeleteExam(${item.id})" class="action-btn delete"><i class="fas fa-trash"></i></button>
                        </td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;
            
            // Update pagination
            updatePagination(result.pagination);
        } else {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-slate-400"><i class="fas fa-folder-open text-4xl mb-2"></i><br>Belum ada data ujian</td></tr>';
        }
    } catch (error) {
        console.error('Error:', error);
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-red-400">Gagal memuat data</td></tr>';
    }
}

// Fungsi untuk melihat detail ujian
async function viewExamDetail(id) {
    try {
        const response = await fetch(`api/get_exam_detail.php?id=${id}`);
        const result = await response.json();
        
        if (result.success) {
            const data = result.data;
            const details = data.details || [];
            
            let detailsHtml = '';
            details.forEach((item, index) => {
                detailsHtml += `
                    <div class="border-b border-slate-100 py-3 ${item.is_correct ? 'bg-green-50' : 'bg-red-50'} rounded-lg px-3 mb-2">
                        <div class="flex justify-between items-center">
                            <span class="font-bold">Soal ${index + 1}: ${item.question_text}</span>
                            <span class="${item.is_correct ? 'text-green-600' : 'text-red-600'} font-bold">
                                ${item.is_correct ? '✓ BENAR' : '✗ SALAH'}
                            </span>
                        </div>
                        <div class="text-sm text-slate-600 mt-1">
                            Jawaban: <span class="font-mono bg-white px-2 py-0.5 rounded">${item.user_answer}</span>
                            <span class="ml-2 text-xs text-slate-400">Keyakinan: ${item.confidence}%</span>
                        </div>
                    </div>
                `;
            });
            
            const content = `
                <div class="bg-purple-50 p-4 rounded-xl mb-4">
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <div class="text-xs text-purple-600">Nama</div>
                            <div class="font-bold">${escapeHtml(data.student_name)}</div>
                        </div>
                        <div>
                            <div class="text-xs text-purple-600">Tanggal</div>
                            <div class="font-bold">${data.exam_date_formatted}</div>
                        </div>
                        <div>
                            <div class="text-xs text-purple-600">Benar/Salah</div>
                            <div class="font-bold"><span class="text-green-600">${data.correct_answers}</span> / <span class="text-red-600">${data.wrong_answers}</span></div>
                        </div>
                        <div>
                            <div class="text-xs text-purple-600">Nilai</div>
                            <div class="font-bold text-2xl text-purple-700">${data.score}</div>
                        </div>
                        <div>
                            <div class="text-xs text-purple-600">Durasi</div>
                            <div class="font-bold">${Math.floor(data.duration/60)} menit ${data.duration%60} detik</div>
                        </div>
                        <div>
                            <div class="text-xs text-purple-600">Total Soal</div>
                            <div class="font-bold">${data.total_questions}</div>
                        </div>
                    </div>
                </div>
                <h4 class="font-bold mb-2">Detail Jawaban:</h4>
                <div class="max-h-96 overflow-y-auto custom-scroll">
                    ${detailsHtml || '<p class="text-slate-400">Tidak ada detail</p>'}
                </div>
            `;
            
            document.getElementById('exam-detail-content').innerHTML = content;
            openModal('exam-detail-modal');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Gagal memuat detail');
    }
}

// Fungsi untuk menghapus hasil ujian
function confirmDeleteExam(id) {
    document.getElementById('confirm-title').innerText = 'Hapus data ujian?';
    document.getElementById('confirm-action-btn').onclick = () => deleteExamResult(id);
    openModal('confirm-modal');
}

async function deleteExamResult(id) {
    closeModal('confirm-modal');
    
    try {
        const response = await fetch(`api/delete_exam_result.php?id=${id}`, {
            method: 'DELETE'
        });
        const result = await response.json();
        
        if (result.success) {
            showNotification('✅ Data berhasil dihapus', 'success');
            loadExamHistory();
        } else {
            showNotification('❌ Gagal menghapus data', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('❌ Gagal terhubung ke server', 'error');
    }
}

// Fungsi untuk menampilkan notifikasi sederhana
function showNotification(message, type = 'info') {
    // Buat elemen notifikasi
    const notif = document.createElement('div');
    notif.className = `fixed top-4 right-4 px-4 py-2 rounded-lg shadow-lg z-[200] ${
        type === 'success' ? 'bg-green-500' : 
        type === 'error' ? 'bg-red-500' : 'bg-blue-500'
    } text-white font-bold animate-bounce-in`;
    notif.style.animation = 'bounceIn 0.5s';
    notif.innerText = message;
    
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.remove();
    }, 3000);
}

// Escape HTML untuk keamanan
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Update pagination
function updatePagination(pagination) {
    const info = document.getElementById('pagination-info');
    const buttons = document.getElementById('pagination-buttons');
    
    if (!info || !buttons) return;
    
    info.innerHTML = `Menampilkan ${(pagination.current_page - 1) * pagination.per_page + 1} - ${Math.min(pagination.current_page * pagination.per_page, pagination.total_data)} dari ${pagination.total_data} data`;
    
    let btnHtml = '';
    for (let i = 1; i <= pagination.total_pages; i++) {
        btnHtml += `
            <button onclick="loadExamHistory(${i})" class="px-3 py-1 rounded-lg ${i === pagination.current_page ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'} transition-colors">
                ${i}
            </button>
        `;
    }
    buttons.innerHTML = btnHtml;
}

// ============================================
// FUNGSI UTAMA MEDIAPIPE
// ============================================
function createClass(name) { 
    return { 
        id: (Date.now() + Math.random()).toString(), 
        name: name, 
        count: 0 
    }; 
}

function initClasses() { 
    const saved = localStorage.getItem('customClasses');
    if (saved) {
        const parsed = JSON.parse(saved);
        CLASSES = parsed.map(c => ({ 
            id: (Date.now() + Math.random()).toString(), 
            name: c.name, 
            count: 0 
        }));
    } else {
        for (let i = 65; i <= 90; i++) {
            CLASSES.push(createClass(String.fromCharCode(i)));
        }
    }
    renderTrainingButtons(); 
}

function saveClasses() {
    const toSave = CLASSES.map(c => ({ name: c.name }));
    localStorage.setItem('customClasses', JSON.stringify(toSave));
}

function init() {
    initClasses();
    classifier = knnClassifier.create();
    const hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`
    });
    hands.setOptions({ 
        maxNumHands: 2, 
        modelComplexity: 0, 
        minDetectionConfidence: 0.7, 
        minTrackingConfidence: 0.5 
    });
    hands.onResults(onResults);
    const camera = new Camera(videoElement, { 
        onFrame: async () => { 
            await hands.send({image: videoElement}); 
        }, 
        width: 640, 
        height: 360 
    });
    camera.start();
    
    setTimeout(() => {
        loadingScreen.style.display = 'none';
    }, 2000);
}

function getMovementScore(landmarks) {
    if (!lastLandmarks) { 
        lastLandmarks = landmarks; 
        return 100; 
    } 
    
    let dist = 0;
    const keyPoints = [0, 4, 8, 12, 16, 20];
    for(let i=0; i<keyPoints.length; i++) {
        const idx = keyPoints[i];
        if (landmarks[idx] && lastLandmarks[idx]) {
            const dx = landmarks[idx].x - lastLandmarks[idx].x;
            const dy = landmarks[idx].y - lastLandmarks[idx].y;
            dist += Math.sqrt(dx*dx + dy*dy) * 100;
        }
    }
    
    lastLandmarks = landmarks;
    return dist; 
}

function onResults(results) {
    loadingScreen.style.display = 'none';
    detectedHands = results.multiHandLandmarks || [];
    
    const wrapper = document.getElementById('main-camera-wrapper');
    canvasElement.width = wrapper.clientWidth;
    canvasElement.height = wrapper.clientHeight;
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    
    if (detectedHands.length > 0) {
        handStatus.innerText = `✨ ${detectedHands.length} Tangan`;
        handStatus.classList.replace('bg-black/50', 'bg-green-500');
        
        const moveScore = getMovementScore(detectedHands[0]);
        let isStable = moveScore < 50;
        
        for (const landmarks of detectedHands) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
                color: isStable ? '#00FF00' : '#FFFF00', 
                lineWidth: 4
            });
            drawLandmarks(canvasCtx, landmarks, {
                color: '#FF0000', 
                lineWidth: 1, 
                radius: 4
            });
        }
        
        if (classifier.getNumClasses() > 0) {
            if (isStable) {
                 if (currentMode === 'practice' && examIsRunning) {
                     predictGestureForExam();
                 } else if (currentMode === 'practice' && !examIsRunning) {
                     // Mode latihan biasa
                     predictGesture();
                 } else if (currentMode === 'train' && !isTraining) {
                     predictGesture();
                 }
                 if (currentMode === 'game_playing') {
                      if (activeGameType === 'snake') predictGestureForSnake();
                      if (activeGameType === 'ladders') predictGestureForLadders();
                 }
            } else {
                 if (currentMode === 'train' && !isTraining) {
                     const label = document.getElementById('result-label');
                     if(label) label.innerText = "Stabilkan Tangan...";
                     const bar = document.getElementById('confidence-bar');
                     if(bar) bar.style.width = '0%';
                 }
                 if (currentMode === 'practice') {
                     const status = document.getElementById('practice-status');
                     if(status) status.innerText = "Stabilkan...";
                 }
            }
        }
    } else {
        handStatus.innerText = "✋ Mencari Tangan...";
        handStatus.classList.replace('bg-green-500', 'bg-black/50');
        if (currentMode === 'practice') {
              updatePracticeUI("...", 0);
              document.getElementById('practice-status').innerText = "...";
        }
    }
    canvasCtx.restore();
}

function getFeatures() {
    if (detectedHands.length === 0) return null;
    const sortedHands = [...detectedHands].sort((a, b) => a[0].x - b[0].x);
    let features = [];
    
    features.push(...(sortedHands[0] ? sortedHands[0].flatMap(lm => [
        lm.x - sortedHands[0][0].x, 
        lm.y - sortedHands[0][0].y, 
        lm.z - sortedHands[0][0].z
    ]) : new Array(63).fill(0)));
    
    features.push(...(sortedHands[1] ? sortedHands[1].flatMap(lm => [
        lm.x - sortedHands[1][0].x, 
        lm.y - sortedHands[1][0].y, 
        lm.z - sortedHands[1][0].z
    ]) : new Array(63).fill(0)));
    
    return features;
}

async function predictGesture() {
    const features = getFeatures(); 
    if (!features) return;
    
    const tensor = tf.tensor(features);
    try {
        let kVal = Math.min(10, CLASSES.length);
        if(kVal < 1) kVal = 1;
        
        const result = await classifier.predictClass(tensor, kVal);
        
        const detectedClass = CLASSES.find(c => c.id === result.label);
        const isTrained = detectedClass && detectedClass.count > 0;
        
        let isValidPrediction = false;
        let distance = Infinity;
        let confidence = 0;
        
        if (result.confidences && result.confidences[result.label]) {
            confidence = result.confidences[result.label];
        }
        
        const dataset = classifier.getClassifierDataset();
        if (dataset[result.label]) {
            const classData = dataset[result.label];
            const inputTensor = tensor.reshape([1, features.length]);
            const dists = tf.sub(classData, inputTensor).pow(2).sum(1).sqrt();
            distance = dists.min().dataSync()[0];
            dists.dispose();
            inputTensor.dispose();

            if (isTrained && distance <= 1.8) {
                isValidPrediction = true;
            }
        }
        
        processPrediction(result, isValidPrediction, distance, confidence);
        
    } catch(e){
        console.error("Prediction error:", e);
        processPrediction({label: 'unknown', confidences: {}}, false, Infinity, 0);
    } finally { 
        tensor.dispose(); 
    }
}

function processPrediction(result, isValidPrediction, distance, confidence) {
    let displayText = "Tidak Diketahui";
    let confidencePercent = 0;
    
    if (isValidPrediction && result && result.label !== 'unknown') {
        const detectedClass = CLASSES.find(c => c.id === result.label);
        if (detectedClass) {
            displayText = detectedClass.name;
            confidencePercent = Math.round(confidence * 100);
            
            if (distance < 0.6) {
                confidencePercent = Math.min(100, confidencePercent + 20);
            }
            else if (distance > 1.2) {
                confidencePercent = Math.max(40, confidencePercent - 20);
            }
        }
    }

    if (!isTraining && currentMode === 'train') {
        const title = document.getElementById('result-title');
        const label = document.getElementById('result-label');
        const bar = document.getElementById('confidence-bar');
        
        if(title) title.innerText = "Prediksi Saat Ini";
        if(label) {
            label.innerText = displayText; 
            if (displayText === "Tidak Diketahui") {
                label.style.color = '#94a3b8';
            } else {
                label.style.color = '#a855f7';
            }
        }
        if(bar) {
            bar.style.width = `${confidencePercent}%`;
            bar.style.backgroundColor = displayText === 'Tidak Diketahui' ? '#94a3b8' : '#a855f7';
        }
    }

    if (currentMode === 'practice' && !examIsRunning) {
        if (displayText === 'Tidak Diketahui') {
            updatePracticeUI("❓", 0);
            const status = document.getElementById('practice-status');
            if(status) {
                status.innerText = "Tidak Diketahui";
                status.className = "text-5xl md:text-6xl font-bold text-gray-400 break-words min-h-[80px] flex items-center justify-center";
            }
            previousLabel = "unknown"; 
        } else {
            updatePracticeUI("✨", confidencePercent);
            const status = document.getElementById('practice-status');
            if(status) {
                status.innerText = displayText;
                status.className = "text-5xl md:text-6xl font-bold text-slate-800 break-words min-h-[80px] flex items-center justify-center";
            }
            
            if (currentExamQuestion && displayText !== previousLabel) {
                checkExamAnswer(displayText, confidencePercent);
            }
            
            if (displayText !== previousLabel && document.getElementById('voice-toggle') && document.getElementById('voice-toggle').checked) {
                window.speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(displayText); 
                u.lang = 'id-ID'; 
                u.rate = 1.1; 
                window.speechSynthesis.speak(u);
            }
            
            previousLabel = displayText; 
        }
    }
}

// ============================================
// FUNGSI UJIAN DENGAN COUNTDOWN
// ============================================

// Fungsi untuk menampilkan modal input nama
function showExamNameModal() {
    // Cek apakah ada data gestur
    const validClasses = CLASSES.filter(c => c.count > 0);
    if (validClasses.length === 0) {
        showEmptyDataNotification();
        return;
    }
    
    document.getElementById('exam-student-name').value = '';
    openModal('exam-name-modal');
}

// Fungsi untuk memulai ujian dengan nama
function startExamWithName() {
    const name = document.getElementById('exam-student-name').value.trim();
    if (!name) {
        alert('Masukkan nama terlebih dahulu!');
        return;
    }
    
    examStudentName = name;
    closeModal('exam-name-modal');
    startOfficialExam();
}

// Fungsi untuk memulai ujian resmi
function startOfficialExam() {
    // Reset variabel ujian
    examCorrect = 0;
    examWrong = 0;
    examScore = 0;
    examTimeLeft = 300; // 5 menit
    examCurrentQuestionIndex = 0;
    examAnswers = [];
    examIsRunning = true;
    examStartTime = Date.now();
    
    // Generate soal ujian (acak dari CLASSES yang sudah dilatih)
    const validClasses = CLASSES.filter(c => c.count > 0);
    examQuestions = [];
    for (let i = 0; i < examTotalQuestions; i++) {
        const randomIndex = Math.floor(Math.random() * validClasses.length);
        examQuestions.push(validClasses[randomIndex]);
    }
    
    // Update UI
    document.getElementById('exam-correct').innerText = '0';
    document.getElementById('exam-wrong').innerText = '0';
    document.getElementById('exam-score').innerText = '0';
    document.getElementById('exam-final-score').innerText = '0';
    document.getElementById('exam-score-display').innerText = '0 ✓';
    document.getElementById('exam-progress').innerText = `0/${examTotalQuestions}`;
    
    // Mulai timer
    if (examTimer) clearInterval(examTimer);
    examTimer = setInterval(updateExamTimer, 1000);
    
    // Tampilkan soal pertama
    showNextExamQuestion();
    
    // Notifikasi mulai
    showNotification(`🎯 Ujian dimulai! Selamat mengerjakan, ${examStudentName}!`, 'success');
}

// Fungsi untuk update timer
function updateExamTimer() {
    if (!examIsRunning) return;
    
    examTimeLeft--;
    
    const minutes = Math.floor(examTimeLeft / 60);
    const seconds = examTimeLeft % 60;
    document.getElementById('exam-timer').innerText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    // Peringatan waktu habis
    if (examTimeLeft <= 0) {
        finishExam();
    } else if (examTimeLeft === 60) {
        showNotification('⏰ Sisa waktu 1 menit!', 'warning');
    } else if (examTimeLeft === 10) {
        // Efek visual
        document.getElementById('exam-timer').classList.add('text-red-300', 'animate-pulse');
    }
}

// Fungsi untuk menampilkan soal berikutnya
function showNextExamQuestion() {
    if (examCurrentQuestionIndex >= examQuestions.length) {
        finishExam();
        return;
    }
    
    currentExamQuestion = examQuestions[examCurrentQuestionIndex];
    document.getElementById('exam-question').innerText = currentExamQuestion.name;
    document.getElementById('exam-progress').innerText = `${examCurrentQuestionIndex + 1}/${examTotalQuestions}`;
}

// Fungsi untuk prediksi gesture saat ujian
async function predictGestureForExam() {
    const features = getFeatures();
    if (!features) return;
    
    const tensor = tf.tensor(features);
    try {
        const result = await classifier.predictClass(tensor, Math.min(10, CLASSES.length));
        
        const detectedClass = CLASSES.find(c => c.id === result.label);
        if (!detectedClass || detectedClass.count === 0) return;
        
        const dataset = classifier.getClassifierDataset();
        if (dataset[result.label]) {
            const dist = tf.sub(dataset[result.label], tensor.reshape([1, features.length]))
                        .pow(2).sum(1).sqrt().min().dataSync()[0];
            if (dist > 1.8) return;
        }
        
        const confidence = result.confidences[result.label] || 0;
        const confidencePercent = Math.round(confidence * 100);
        
        // Update UI
        const status = document.getElementById('practice-status');
        if (status) {
            status.innerText = detectedClass.name;
        }
        document.getElementById('practice-confidence').innerText = `Yakin: ${confidencePercent}%`;
        
        // Cek jawaban jika berbeda dari sebelumnya
        if (detectedClass.name !== previousLabel && examIsRunning) {
            checkExamAnswer(detectedClass.name, confidencePercent);
        }
        
        previousLabel = detectedClass.name;
        
    } catch(e) {
        console.error("Exam prediction error:", e);
    } finally {
        tensor.dispose();
    }
}

// Fungsi untuk memeriksa jawaban ujian
function checkExamAnswer(userGesture, confidence) {
    if (!currentExamQuestion || !examIsRunning) return;
    
    const isCorrect = userGesture === currentExamQuestion.name;
    const feedbackEl = document.getElementById('answer-feedback');
    const feedbackIcon = document.getElementById('feedback-icon');
    const feedbackText = document.getElementById('feedback-text');
    
    // Simpan jawaban
    examAnswers.push({
        question: currentExamQuestion.name,
        answer: userGesture,
        is_correct: isCorrect ? 1 : 0,
        confidence: confidence
    });
    
    if (isCorrect) {
        examCorrect++;
        examScore += 10; // Setiap jawaban benar 10 poin
        
        feedbackEl.className = 'w-full answer-correct p-4 rounded-xl text-white font-bold mb-4 transition-all';
        feedbackIcon.innerText = '✅';
        feedbackText.innerText = `BENAR! +10 Poin`;
        feedbackEl.style.display = 'block';
        
        // Confetti kecil
        confetti({
            particleCount: 30,
            spread: 45,
            origin: { y: 0.6 }
        });
        
    } else {
        examWrong++;
        
        feedbackEl.className = 'w-full answer-wrong p-4 rounded-xl text-white font-bold mb-4 transition-all';
        feedbackIcon.innerText = '❌';
        feedbackText.innerText = `SALAH! Yang diminta adalah "${currentExamQuestion.name}"`;
        feedbackEl.style.display = 'block';
        
        if (navigator.vibrate) navigator.vibrate(200);
    }
    
    // Update UI statistik
    document.getElementById('exam-correct').innerText = examCorrect;
    document.getElementById('exam-wrong').innerText = examWrong;
    document.getElementById('exam-score').innerText = examScore;
    document.getElementById('exam-final-score').innerText = examScore;
    document.getElementById('exam-score-display').innerText = `${examScore} ✓`;
    
    // Feedback hilang setelah 1.5 detik
    if (answerFeedbackTimeout) clearTimeout(answerFeedbackTimeout);
    answerFeedbackTimeout = setTimeout(() => {
        if (feedbackEl) feedbackEl.style.display = 'none';
    }, 1500);
    
    // Lanjut ke soal berikutnya
    examCurrentQuestionIndex++;
    showNextExamQuestion();
}

// Fungsi untuk menyelesaikan ujian
async function finishExam() {
    if (!examIsRunning) return;
    
    examIsRunning = false;
    if (examTimer) clearInterval(examTimer);
    
    // Hitung nilai akhir (maksimal 100)
    const finalScore = Math.round((examCorrect / examTotalQuestions) * 100);
    examScore = finalScore;
    
    // Tampilkan hasil di tengah layar
    const feedbackEl = document.getElementById('answer-feedback');
    feedbackEl.className = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 p-6 rounded-xl text-white font-bold mb-4 transition-all';
    feedbackEl.innerHTML = `
        <div class="text-center">
            <div class="text-5xl mb-2">🎉</div>
            <div class="text-2xl font-bold mb-2">UJIAN SELESAI!</div>
            <div class="grid grid-cols-2 gap-4 mt-4">
                <div class="bg-white/20 p-2 rounded-lg">
                    <div class="text-xs opacity-75">Benar</div>
                    <div class="text-3xl font-bold">${examCorrect}</div>
                </div>
                <div class="bg-white/20 p-2 rounded-lg">
                    <div class="text-xs opacity-75">Salah</div>
                    <div class="text-3xl font-bold">${examWrong}</div>
                </div>
            </div>
            <div class="mt-4 text-3xl font-bold">NILAI: ${examScore}</div>
        </div>
    `;
    feedbackEl.style.display = 'block';
    
    // Simpan ke database
    await saveExamResultToDatabase();
    
    // Tampilan tambahan
    confetti({
        particleCount: 200,
        spread: 100,
        origin: { y: 0.6 }
    });
    
    // Reset setelah 5 detik
    setTimeout(() => {
        feedbackEl.style.display = 'none';
        // Reset ke mode latihan biasa
        generateNewExamQuestion();
    }, 5000);
}

// Fungsi untuk generate soal latihan (bukan ujian resmi)
function generateNewExamQuestion() {
    if (examIsRunning) return; // Jangan ganggu ujian yang sedang berjalan
    
    const validClasses = CLASSES.filter(c => c.count > 0);
    if (validClasses.length === 0) {
        showEmptyDataNotification();
        return;
    }
    
    const randomIndex = Math.floor(Math.random() * validClasses.length);
    currentExamQuestion = validClasses[randomIndex];
    
    const examQuestionEl = document.getElementById('exam-question');
    if (examQuestionEl) {
        examQuestionEl.innerText = currentExamQuestion.name;
    }
    
    const feedbackEl = document.getElementById('answer-feedback');
    if (feedbackEl) {
        feedbackEl.style.display = 'none';
    }
}

// Fungsi untuk update practice UI
function updatePracticeUI(emoji, conf) { 
    const confEl = document.getElementById('practice-confidence');
    if(confEl) confEl.innerText = `Yakin: ${Math.round(conf)}%`; 
}

// ============================================
// FUNGSI SNIPE & LADDERS (SINGKAT, tetap sama)
// ============================================
async function predictGestureForSnake() {
    const features = getFeatures(); 
    if (!features) return;
    
    const tensor = tf.tensor(features);
    try {
        const result = await classifier.predictClass(tensor, 10);
        
        const detectedClass = CLASSES.find(c => c.id === result.label);
        if (!detectedClass || detectedClass.count === 0) return;
        
        const dataset = classifier.getClassifierDataset();
        if (dataset[result.label]) {
            const dist = tf.sub(dataset[result.label], tensor.reshape([1, features.length]))
                        .pow(2).sum(1).sqrt().min().dataSync()[0];
            if (dist > 1.8) return;
        }

        if (result.label && currentQuestion) {
            if (result.label === currentQuestion.id) {
                isAppleEdible = true;
                appleEdibleTimer = Date.now() + 1500; 
            }
        }
    } catch(e){} finally { tensor.dispose(); }
}

async function predictGestureForLadders() {
    if (laddersState !== 'QUIZ') return;
    const features = getFeatures(); 
    if (!features) return;
    
    const tensor = tf.tensor(features);
    try {
        const result = await classifier.predictClass(tensor, 10);
        
        const detectedClass = CLASSES.find(c => c.id === result.label);
        if (!detectedClass || detectedClass.count === 0) return;
        
        const dataset = classifier.getClassifierDataset();
        if (dataset[result.label]) {
            const dist = tf.sub(dataset[result.label], tensor.reshape([1, features.length]))
                        .pow(2).sum(1).sqrt().min().dataSync()[0];
            if (dist > 1.8) {
                return;
            }
        }
        
        if (result.label && currentQuestion) {
            if (result.label === currentQuestion.id) {
                handleLaddersAnswer(true);
            }
        }
    } catch(e){} finally { tensor.dispose(); }
}

function handleLaddersAnswer(correct) {
    if(laddersState !== 'QUIZ') return;
    // ... implementasi handle ladders answer (sama seperti sebelumnya) ...
}

// ============================================
// FUNGSI MODE SWITCH
// ============================================
function switchMode(mode) {
    clearAllTimeouts();
    
    // Hentikan ujian jika sedang berjalan
    if (examIsRunning) {
        examIsRunning = false;
        if (examTimer) clearInterval(examTimer);
    }
    
    currentMode = mode;
    
    const sections = ['section-train', 'section-practice', 'section-game', 'section-history'];
    
    sections.forEach(id => {
       const el = document.getElementById(id);
       if(el) { 
           el.classList.replace('active-mode', 'hidden-mode'); 
           el.classList.add('hidden-mode'); 
       }
    });
    
    const normalCamContainer = document.getElementById('camera-container-normal');
    const camWrapper = document.getElementById('main-camera-wrapper');
    
    if(normalCamContainer && camWrapper) { 
        normalCamContainer.prepend(camWrapper); 
        camWrapper.classList.remove('game-camera', 'hidden'); 
    }
    
    ['mode-train-btn', 'mode-practice-btn', 'mode-game-btn', 'mode-history-btn'].forEach(btn => {
        const el = document.getElementById(btn);
        if(el) {
            el.className = "flex-1 px-4 md:px-6 py-2 rounded-full font-bold transition-all text-slate-400 hover:bg-slate-50 text-xs md:text-base whitespace-nowrap";
        }
    });

    if (mode === 'game_hub' || mode === 'game_difficulty_menu' || mode === 'game_playing') {
        const secGame = document.getElementById('section-game');
        if(secGame) secGame.classList.replace('hidden-mode', 'active-mode');
        const gameBtn = document.getElementById('mode-game-btn');
        if(gameBtn) {
            gameBtn.className = "flex-1 px-4 md:px-6 py-2 rounded-full font-bold bg-indigo-100 text-indigo-600 shadow-sm text-xs md:text-base whitespace-nowrap";
        }
        
        const sharedLayout = document.getElementById('shared-layout');
        if(sharedLayout) sharedLayout.classList.add('hidden');
        
        // Handle game hub visibility
        const hub = document.getElementById('game-hub');
        const diffMenu = document.getElementById('game-difficulty-menu');
        const laddersMenu = document.getElementById('ladders-menu');
        const playArea = document.getElementById('game-play-area');
        
        if (hub) hub.classList.add('hidden'); 
        if (diffMenu) diffMenu.classList.add('hidden'); 
        if (laddersMenu) laddersMenu.classList.add('hidden'); 
        if (playArea) playArea.classList.add('hidden'); 
        
        if (mode === 'game_hub') { 
            if (hub) hub.classList.remove('hidden'); 
            if(camWrapper) camWrapper.classList.add('hidden'); 
            activeGameType = 'none'; 
        }
        
    } else {
        const sec = document.getElementById('section-' + mode);
        if(sec) sec.classList.replace('hidden-mode', 'active-mode');
        const sharedLayout = document.getElementById('shared-layout');
        if(sharedLayout) sharedLayout.classList.remove('hidden');
        if(camWrapper) camWrapper.classList.remove('hidden');
        
        if (mode === 'practice') {
            const hasData = CLASSES.some(c => c.count > 0);
            if (!hasData) { 
                showEmptyDataNotification();
                switchMode('train'); 
                return; 
            }
            
            // Reset UI practice
            document.getElementById('exam-correct').innerText = '0';
            document.getElementById('exam-wrong').innerText = '0';
            document.getElementById('exam-score').innerText = '0';
            document.getElementById('exam-final-score').innerText = '0';
            document.getElementById('exam-timer').innerText = '05:00';
            document.getElementById('exam-progress').innerText = '0/10';
            
            generateNewExamQuestion();
            
            const pracBtn = document.getElementById('mode-practice-btn');
            if(pracBtn) {
                pracBtn.className = "flex-1 px-4 md:px-6 py-2 rounded-full font-bold bg-purple-100 text-purple-600 shadow-sm text-xs md:text-base whitespace-nowrap";
            }
            
            previousLabel = ""; 
        } else if (mode === 'train') {
            const trainBtn = document.getElementById('mode-train-btn');
            if(trainBtn) {
                trainBtn.className = "flex-1 px-4 md:px-6 py-2 rounded-full font-bold bg-purple-100 text-purple-600 shadow-sm text-xs md:text-base whitespace-nowrap";
            }
            
            document.getElementById('result-label').innerText = "Siap Belajar";
        } else if (mode === 'history') {
            const historyBtn = document.getElementById('mode-history-btn');
            if(historyBtn) {
                historyBtn.className = "flex-1 px-4 md:px-6 py-2 rounded-full font-bold bg-purple-100 text-purple-600 shadow-sm text-xs md:text-base whitespace-nowrap";
            }
            loadExamHistory();
        }
    }
}

// ============================================
// FUNGSI TRAINING
// ============================================
function renderTrainingButtons() {
    const grid = document.getElementById('training-grid'); 
    grid.innerHTML = '';
    CLASSES.forEach((cls) => {
        const btn = document.createElement('div');
        btn.className = `magic-card bg-white border-2 border-slate-200 hover:border-purple-400 rounded-xl p-2 md:p-3 flex flex-col items-center justify-center gap-1 md:gap-2 relative overflow-hidden group h-24 md:h-28 cursor-pointer`;
        const start = (e) => { 
            if (e.target.closest('.delete-btn')) return; 
            if (e.type === 'touchstart') e.preventDefault(); 
            startTraining(cls.id); 
        };
        const stop = () => stopTraining();
        btn.addEventListener('mousedown', start); 
        btn.addEventListener('touchstart', start, {passive: false});
        btn.addEventListener('mouseup', stop); 
        btn.addEventListener('mouseleave', stop); 
        btn.addEventListener('touchend', stop);
        btn.innerHTML = `
            <div class="delete-btn" onclick="confirmDeleteOne('${cls.id}', '${cls.name}')">✕</div>
            <div class="text-xl md:text-2xl font-bold text-slate-700 group-active:scale-110 transition-transform truncate w-full text-center pointer-events-none">${cls.name}</div>
            <div class="text-[10px] md:text-xs text-slate-400 px-2 py-1 bg-slate-100 rounded-md transition-colors group-active:bg-purple-100 group-active:text-purple-600 font-mono pointer-events-none" id="count-${cls.id}">${cls.count}</div>
            <div class="absolute bottom-0 left-0 w-full h-1 bg-purple-500 opacity-0 group-active:opacity-100 transition-opacity pointer-events-none"></div>
        `;
        grid.appendChild(btn);
    });
    const totalEl = document.getElementById('total-classes');
    if(totalEl) totalEl.innerText = `Total: ${CLASSES.length} Mantra`;
}

function startTraining(id) { 
    if(detectedHands.length === 0) return; 
    isTraining = true; 
    const cls = CLASSES.find(c => c.id === id); 
    if(!cls) return; 
    
    const resLabel = document.getElementById('result-label');
    if(resLabel) resLabel.innerText = `Merekam: ${cls.name}`; 
    addExample(cls); 
    trainingInterval = setInterval(() => addExample(cls), 100); 
}

function stopTraining() { 
    isTraining = false; 
    const resLabel = document.getElementById('result-label');
    if(resLabel) resLabel.innerText = 'Siap Belajar'; 
    clearInterval(trainingInterval); 
}

function addExample(cls) { 
    const f = getFeatures(); 
    if(!f) return; 
    classifier.addExample(tf.tensor(f), cls.id); 
    cls.count++; 
    renderTrainingButtons(); 
}

// ============================================
// FUNGSI MODAL & NOTIFIKASI
// ============================================
function openModal(id) { 
    document.getElementById(id).classList.add('modal-show'); 
}

function closeModal(id) { 
    document.getElementById(id).classList.remove('modal-show'); 
}

function showEmptyDataNotification() {
    document.getElementById('notification-overlay').classList.add('show');
    document.getElementById('empty-data-notification').classList.add('show');
}

function closeNotificationAndGoToTrain() {
    document.getElementById('notification-overlay').classList.remove('show');
    document.getElementById('empty-data-notification').classList.remove('show');
    switchMode('train');
}

function confirmDeleteOne(id, name) { 
    event.stopPropagation(); 
    const title = document.getElementById('confirm-title');
    const btn = document.getElementById('confirm-action-btn');
    if(title) title.innerText = `Yakin hapus "${name}"?`; 
    if(btn) btn.onclick = () => deleteClass(id); 
    openModal('confirm-modal'); 
}

function confirmResetAll() { 
    const title = document.getElementById('confirm-title');
    const btn = document.getElementById('confirm-action-btn');
    if(title) title.innerText = 'Reset semua data?'; 
    if(btn) btn.onclick = () => resetAllData(); 
    openModal('confirm-modal'); 
}

function deleteClass(id) { 
    try {
        classifier.clearClass(id);
    } catch(e){} 
    CLASSES = CLASSES.filter(c => c.id !== id); 
    saveClasses(); 
    renderTrainingButtons(); 
    closeModal('confirm-modal'); 
}

function resetAllData() { 
    classifier.clearAllClasses(); 
    CLASSES.forEach(c => c.count = 0); 
    renderTrainingButtons(); 
    closeModal('confirm-modal'); 
}

function addNewClass() { 
    const i = document.getElementById('new-class-input'); 
    const n = i.value.trim().toUpperCase(); 
    if(!n) {
        alert("Wah, namanya masih kosong nih!"); 
        return;
    } 
    if(CLASSES.some(c => c.name === n)) {
        alert("Hmm, nama itu sudah ada. Coba nama lain yuk!"); 
        return;
    } 
    CLASSES.push(createClass(n)); 
    saveClasses(); 
    i.value = ''; 
    renderTrainingButtons(); 
}

// ============================================
// FUNGSI SKIN & GIFT
// ============================================
function openSkinShop() {
    const contentSkins = document.getElementById('content-skins');
    contentSkins.innerHTML = SKINS.map(skin => {
        const locked = !unlockedSkins.includes(skin.id);
        return `<div onclick="${locked ? '' : `selectSkin('${skin.id}')`}" 
                 class="border-2 ${currentSkin === skin.id ? 'border-purple-500 bg-purple-50' : 'border-slate-100'} p-3 rounded-xl flex flex-col items-center gap-2 ${locked ? 'opacity-50 grayscale' : 'cursor-pointer hover:bg-slate-50'}">
                    <div class="w-8 h-8 rounded-full shadow-sm" style="background:linear-gradient(135deg, ${skin.color1}, ${skin.color2})"></div>
                    <div class="text-xs font-bold text-slate-700">${skin.name}</div>
                    ${locked ? `<div class="text-[10px] text-red-400">Skor ${skin.req}+</div>` : ''}
                </div>`;
    }).join('');
    openModal('skin-modal');
}

function switchTab(tab) {
    if(tab === 'skins') {
        document.getElementById('content-skins').classList.remove('hidden');
        document.getElementById('content-gifts').classList.add('hidden');
        document.getElementById('tab-skins').className = "px-4 py-2 rounded-lg font-bold bg-purple-100 text-purple-700";
        document.getElementById('tab-gifts').className = "px-4 py-2 rounded-lg font-bold text-slate-400 hover:bg-slate-50";
        openSkinShop(); 
    } else {
        document.getElementById('content-skins').classList.add('hidden');
        document.getElementById('content-gifts').classList.remove('hidden');
        document.getElementById('tab-skins').className = "px-4 py-2 rounded-lg font-bold text-slate-400 hover:bg-slate-50";
        document.getElementById('tab-gifts').className = "px-4 py-2 rounded-lg font-bold bg-purple-100 text-purple-700";
        document.getElementById('content-gifts').innerHTML = unlockedGifts.map(g => 
            `<div class="bg-slate-50 p-3 rounded-xl flex flex-col items-center">
                <div class="text-3xl mb-1">${g.icon}</div>
                <div class="text-xs font-bold text-slate-700">${g.name}</div>
                <div class="text-[10px] bg-purple-200 text-purple-800 px-2 rounded-full mt-1">x${g.count}</div>
            </div>`
        ).join('') || '<div class="col-span-3 text-center text-slate-400 py-10">Belum ada hadiah!</div>';
    }
}

function selectSkin(id) { 
    currentSkin = id; 
    localStorage.setItem('currentSkin', id); 
    closeModal('skin-modal');
}

// ============================================
// FUNGSI GAME (SINGKAT)
// ============================================
function selectGame(game) {
    const hub = document.getElementById('game-hub');
    if(hub) hub.classList.add('hidden');
    
    if(game === 'snake') {
        const diffMenu = document.getElementById('game-difficulty-menu');
        if(diffMenu) {
            diffMenu.classList.remove('hidden');
            diffMenu.classList.add('flex');
        }
    } else if (game === 'ladders') {
        const laddersMenu = document.getElementById('ladders-menu');
        if(laddersMenu) {
            laddersMenu.classList.remove('hidden');
            laddersMenu.classList.add('flex');
        }
    }
}

function backToHub() {
    clearAllTimeouts();
    const diffMenu = document.getElementById('game-difficulty-menu');
    const laddersMenu = document.getElementById('ladders-menu');
    const hub = document.getElementById('game-hub');
    const camWrapper = document.getElementById('main-camera-wrapper');
    
    if(diffMenu) diffMenu.classList.add('hidden');
    if(laddersMenu) laddersMenu.classList.add('hidden');
    if(hub) hub.classList.remove('hidden');
    if(camWrapper) camWrapper.classList.add('hidden');
}

function exitGame() {
    clearAllTimeouts();
    
    if (activeGameType === 'snake') {
        snake = [];
        apple = {x:0, y:0};
        obstacles = [];
        gameScore = 0;
        direction = {x:1, y:0};
    } else if (activeGameType === 'ladders') {
        laddersPlayers = [];
        currentPlayerIndex = 0;
        laddersBoard = [];
    }
    
    activeGameType = 'none';
    
    const playArea = document.getElementById('game-play-area');
    if(playArea) playArea.classList.add('hidden');
    
    const camWrapper = document.getElementById('main-camera-wrapper');
    const normalContainer = document.getElementById('camera-container-normal');
    if(camWrapper && normalContainer) {
        normalContainer.prepend(camWrapper);
        camWrapper.classList.remove('game-camera', 'hidden');
    }
    
    switchMode('game_hub');
}

function startGame(difficulty) {
    // Implementasi start game (sama seperti sebelumnya)
    // ...
}

function startLaddersGame(numPlayers) {
    // Implementasi start ladders (sama seperti sebelumnya)
    // ...
}

// ============================================
// INISIALISASI
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    init();
    
    // Tambahkan event listener untuk search
    const searchInput = document.getElementById('search-history');
    if (searchInput) {
        searchInput.addEventListener('keyup', function(e) {
            if (e.key === 'Enter') {
                loadExamHistory();
            }
        });
    }
});

// ============================================
// FUNGSI DATABASE UNTUK GESTURE
// ============================================

// Fungsi untuk memuat gesture dari database
async function loadGesturesFromDatabase() {
    try {
        const response = await fetch('api/save_gesture.php?action=get_all');
        const result = await response.json();
        
        if (result.success && result.data.length > 0) {
            // Konversi data dari database ke format CLASSES
            const loadedClasses = result.data.map(g => ({
                id: g.id,
                name: g.name,
                count: g.sample_count
            }));
            
            // Update CLASSES
            CLASSES = loadedClasses;
            
            // Render ulang tombol training
            renderTrainingButtons();
            
            console.log('Gesture berhasil dimuat dari database:', loadedClasses.length);
            return true;
        } else {
            // Jika tidak ada data di database, buat data default A-Z
            console.log('Tidak ada gesture di database, membuat default A-Z');
            await createDefaultGestures();
            return false;
        }
    } catch (error) {
        console.error('Error memuat gesture:', error);
        // Fallback ke localStorage
        loadGesturesFromLocalStorage();
        return false;
    }
}

// Fungsi untuk membuat gesture default A-Z
async function createDefaultGestures() {
    CLASSES = [];
    for (let i = 65; i <= 90; i++) {
        const id = (Date.now() + Math.random() + i).toString();
        const name = String.fromCharCode(i);
        CLASSES.push({ 
            id: id, 
            name: name, 
            count: 0 
        });
        
        // Simpan ke database
        await saveGestureToDatabase({
            id: id,
            name: name,
            sample_count: 0,
            sample_data: []
        });
    }
    renderTrainingButtons();
    saveClassesToLocalStorage();
}

// Fungsi untuk menyimpan gesture ke database
async function saveGestureToDatabase(gesture) {
    try {
        const response = await fetch('api/save_gesture.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(gesture)
        });
        
        const result = await response.json();
        return result.success;
    } catch (error) {
        console.error('Error menyimpan gesture:', error);
        return false;
    }
}

// Fungsi untuk menyimpan semua gesture ke database
async function saveAllGesturesToDatabase() {
    for (const cls of CLASSES) {
        await saveGestureToDatabase({
            id: cls.id,
            name: cls.name,
            sample_count: cls.count,
            sample_data: [] // Bisa ditambahkan jika ingin menyimpan sample data
        });
    }
    console.log('Semua gesture tersimpan di database');
}

// Fungsi untuk menghapus gesture dari database
async function deleteGestureFromDatabase(id) {
    try {
        const response = await fetch(`api/save_gesture.php?id=${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        return result.success;
    } catch (error) {
        console.error('Error menghapus gesture:', error);
        return false;
    }
}

// Fungsi untuk mereset semua gesture di database
async function resetAllGesturesInDatabase() {
    try {
        const response = await fetch('api/reset_gestures.php', {
            method: 'POST'
        });
        
        const result = await response.json();
        return result.success;
    } catch (error) {
        console.error('Error mereset gesture:', error);
        return false;
    }
}

// Fungsi untuk menyimpan ke localStorage (backup)
function saveClassesToLocalStorage() {
    const toSave = CLASSES.map(c => ({ 
        id: c.id,
        name: c.name,
        count: c.count 
    }));
    localStorage.setItem('customClasses', JSON.stringify(toSave));
}

// Fungsi untuk memuat dari localStorage (backup)
function loadGesturesFromLocalStorage() {
    const saved = localStorage.getItem('customClasses');
    if (saved) {
        const parsed = JSON.parse(saved);
        CLASSES = parsed.map(c => ({ 
            id: c.id, 
            name: c.name, 
            count: c.count || 0 
        }));
    } else {
        // Buat default A-Z
        CLASSES = [];
        for (let i = 65; i <= 90; i++) {
            CLASSES.push(createClass(String.fromCharCode(i)));
        }
    }
    renderTrainingButtons();
}

// Modifikasi fungsi init
async function init() {
    // Load gesture dari database terlebih dahulu
    await loadGesturesFromDatabase();
    
    classifier = knnClassifier.create();
    const hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`
    });
    hands.setOptions({ 
        maxNumHands: 2, 
        modelComplexity: 0, 
        minDetectionConfidence: 0.7, 
        minTrackingConfidence: 0.5 
    });
    hands.onResults(onResults);
    const camera = new Camera(videoElement, { 
        onFrame: async () => { 
            await hands.send({image: videoElement}); 
        }, 
        width: 640, 
        height: 360 
    });
    camera.start();
    
    setTimeout(() => {
        loadingScreen.style.display = 'none';
    }, 2000);
}

// Modifikasi fungsi addExample
async function addExample(cls) { 
    const f = getFeatures(); 
    if(!f) return; 
    classifier.addExample(tf.tensor(f), cls.id); 
    cls.count++; 
    renderTrainingButtons(); 
    
    // Simpan perubahan ke database
    await saveGestureToDatabase({
        id: cls.id,
        name: cls.name,
        sample_count: cls.count,
        sample_data: [] // Opsional: bisa tambahkan sample data
    });
    
    // Backup ke localStorage
    saveClassesToLocalStorage();
}

// Modifikasi fungsi deleteClass
async function deleteClass(id) { 
    // Hapus dari classifier
    try {
        classifier.clearClass(id);
    } catch(e){} 
    
    // Hapus dari database
    await deleteGestureFromDatabase(id);
    
    // Hapus dari array CLASSES
    CLASSES = CLASSES.filter(c => c.id !== id); 
    
    // Render ulang
    renderTrainingButtons(); 
    
    // Backup ke localStorage
    saveClassesToLocalStorage();
    
    closeModal('confirm-modal'); 
}

// Modifikasi fungsi resetAllData
async function resetAllData() { 
    // Hapus semua dari classifier
    classifier.clearAllClasses(); 
    
    // Hapus semua dari database
    await resetAllGesturesInDatabase();
    
    // Reset count semua class
    CLASSES.forEach(c => c.count = 0); 
    
    // Render ulang
    renderTrainingButtons(); 
    
    // Backup ke localStorage
    saveClassesToLocalStorage();
    
    closeModal('confirm-modal'); 
}

// Modifikasi fungsi addNewClass
async function addNewClass() { 
    const i = document.getElementById('new-class-input'); 
    const n = i.value.trim().toUpperCase(); 
    if(!n) {
        alert("Wah, namanya masih kosong nih!"); 
        return;
    } 
    if(CLASSES.some(c => c.name === n)) {
        alert("Hmm, nama itu sudah ada. Coba nama lain yuk!"); 
        return;
    } 
    
    const newClass = createClass(n);
    CLASSES.push(newClass); 
    
    // Simpan ke database
    await saveGestureToDatabase({
        id: newClass.id,
        name: newClass.name,
        sample_count: 0,
        sample_data: []
    });
    
    i.value = ''; 
    renderTrainingButtons(); 
    
    // Backup ke localStorage
    saveClassesToLocalStorage(); 
}