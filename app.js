// ============================================
// 1. DOM ELEMENTS
// ============================================
const tabs = document.querySelectorAll('.tab-btn');
const videoPrompt = document.getElementById('videoPrompt');
const videoModel = document.getElementById('videoModel');
const videoDuration = document.getElementById('videoDuration');
const videoAspect = document.getElementById('videoAspect');
const videoResolution = document.getElementById('videoResolution');
const videoAudio = document.getElementById('videoAudio');
const generateVideoBtn = document.getElementById('generateVideoBtn');
const videoResults = document.getElementById('videoResults');
const videoPlayer = document.getElementById('videoPlayer');
const downloadVideoBtn = document.getElementById('downloadVideoBtn');
const resetVideoBtn = document.getElementById('resetVideoBtn');

const imagePrompt = document.getElementById('imagePrompt');
const imageStyle = document.getElementById('imageStyle');
const imageSize = document.getElementById('imageSize');
const generateImageBtn = document.getElementById('generateImageBtn');
const imageResults = document.getElementById('imageResults');
const imageDisplay = document.getElementById('imageDisplay');
const downloadImageBtn = document.getElementById('downloadImageBtn');
const resetImageBtn = document.getElementById('resetImageBtn');

const imageUpload = document.getElementById('imageUpload');
const previewImage = document.getElementById('previewImage');
const imagePreview = document.getElementById('imagePreview');
const removeImageBtn = document.getElementById('removeImageBtn');
const uploadArea = document.getElementById('uploadArea');

const loadingIndicator = document.getElementById('loadingIndicator');
const loadingText = document.getElementById('loadingText');
const statusMessage = document.getElementById('statusMessage');

// ============================================
// 2. STATE
// ============================================
let uploadedImageData = null;

// ============================================
// 3. TAB SWITCHING
// ============================================
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        const tabId = tab.dataset.tab;
        document.getElementById('videoTab').classList.toggle('active', tabId === 'video');
        document.getElementById('imageTab').classList.toggle('active', tabId === 'image');
        
        videoResults.style.display = 'none';
        imageResults.style.display = 'none';
        hideStatus();
    });
});

// ============================================
// 4. IMAGE UPLOAD
// ============================================
uploadArea.addEventListener('click', () => imageUpload.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '#667eea';
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.borderColor = '#ddd';
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '#ddd';
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
});

imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleImageFile(file);
});

function handleImageFile(file) {
    if (!file.type.startsWith('image/')) {
        showStatus('Please upload an image file.', 'error');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
        uploadedImageData = event.target.result;
        previewImage.src = uploadedImageData;
        imagePreview.style.display = 'flex';
        uploadArea.style.display = 'none';
        showStatus('✅ Image uploaded successfully!', 'success');
    };
    reader.readAsDataURL(file);
}

removeImageBtn.addEventListener('click', () => {
    uploadedImageData = null;
    imagePreview.style.display = 'none';
    uploadArea.style.display = 'block';
    imageUpload.value = '';
});

// ============================================
// 5. VIDEO GENERATION (Working Version)
// ============================================
generateVideoBtn.addEventListener('click', async () => {
    const prompt = videoPrompt.value.trim();
    const model = videoModel.value;
    const duration = parseInt(videoDuration.value);
    const aspect = videoAspect.value;
    const resolution = videoResolution.value;
    const audio = videoAudio.checked;

    if (!prompt) {
        showStatus('Please describe what you want in the video.', 'error');
        return;
    }

    if (!uploadedImageData) {
        showStatus('Please upload a start image first.', 'error');
        return;
    }

    showLoading(`🎬 Generating video with ${model}... This takes 1-2 minutes`);

    try {
        // Prepare the request
        const payload = {
            model: model,
            image: uploadedImageData,
            prompt: `${prompt}, cinematic, high quality`,
            duration: duration,
            aspect_ratio: aspect,
            resolution: resolution
        };

        // Only add audio for models that support it
        const audioModels = ['veo', 'wan'];
        if (audio && audioModels.includes(model)) {
            payload.audio = true;
        }

        console.log('📤 Sending request:', payload);

        // Call Pollinations AI API
        const response = await fetch('https://gen.pollinations.ai/video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        // Check if response is OK
        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ API Error Response:', errorText);
            
            let errorMessage = `API Error: ${response.status}`;
            try {
                const errorJson = JSON.parse(errorText);
                if (errorJson.error) {
                    errorMessage = errorJson.error;
                }
            } catch (e) {
                errorMessage = errorText || errorMessage;
            }
            throw new Error(errorMessage);
        }

        const data = await response.json();
        console.log('📥 Response:', data);

        if (data.error) {
            throw new Error(data.error);
        }

        if (data.video_url) {
            videoPlayer.src = data.video_url;
            videoResults.style.display = 'block';
            
            // Show audio badge
            const audioBadge = document.querySelector('.audio-badge');
            if (audio && audioModels.includes(model)) {
                audioBadge.textContent = '🔊 Audio Included';
                audioBadge.style.display = 'inline-block';
            } else {
                audioBadge.textContent = '📹 Video Only';
                audioBadge.style.display = 'inline-block';
            }
            
            showStatus('✅ Video generated successfully! Download it now.', 'success');
            hideLoading();
        } else {
            throw new Error('No video URL received. Please try again.');
        }

    } catch (error) {
        console.error('❌ Error:', error);
        const errorMessage = error.message || 'Unknown error occurred';
        showStatus(`❌ Error: ${errorMessage}`, 'error');
        hideLoading();
    }
});

// ============================================
// 6. IMAGE GENERATION
// ============================================
generateImageBtn.addEventListener('click', async () => {
    const prompt = imagePrompt.value.trim();
    if (!prompt) {
        showStatus('Please describe the image you want to create.', 'error');
        return;
    }

    showLoading('🎨 Generating your image... This takes 5-15 seconds');

    try {
        const style = imageStyle.value;
        const size = imageSize.value;
        
        const encodedPrompt = encodeURIComponent(`${prompt}, style: ${style}, high quality`);
        const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${size}&height=${size}&nologo=true`;
        
        imageDisplay.src = imageUrl;
        imageDisplay.onload = () => {
            imageResults.style.display = 'block';
            showStatus('✅ Image generated successfully! Download it now.', 'success');
            hideLoading();
        };
        
        imageDisplay.onerror = () => {
            throw new Error('Failed to load image. Please try again.');
        };
        
    } catch (error) {
        showStatus(`❌ Error: ${error.message}`, 'error');
        hideLoading();
    }
});

// ============================================
// 7. DOWNLOAD FUNCTIONS
// ============================================
downloadVideoBtn.addEventListener('click', () => {
    const url = videoPlayer.src;
    if (url) {
        const link = document.createElement('a');
        link.href = url;
        link.download = `video_${Date.now()}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
});

downloadImageBtn.addEventListener('click', () => {
    const url = imageDisplay.src;
    if (url) {
        const link = document.createElement('a');
        link.href = url;
        link.download = `image_${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
});

// ============================================
// 8. RESET FUNCTIONS
// ============================================
resetVideoBtn.addEventListener('click', () => {
    videoResults.style.display = 'none';
    videoPlayer.src = '';
    hideStatus();
});

resetImageBtn.addEventListener('click', () => {
    imageResults.style.display = 'none';
    imageDisplay.src = '';
    hideStatus();
});

// ============================================
// 9. UI HELPERS
// ============================================
function showLoading(message) {
    loadingIndicator.style.display = 'block';
    loadingText.textContent = message;
    generateVideoBtn.disabled = true;
    generateImageBtn.disabled = true;
    hideStatus();
}

function hideLoading() {
    loadingIndicator.style.display = 'none';
    generateVideoBtn.disabled = false;
    generateImageBtn.disabled = false;
}

function showStatus(message, type = 'info') {
    statusMessage.textContent = message;
    statusMessage.className = `status ${type}`;
    statusMessage.style.display = 'block';
}

function hideStatus() {
    statusMessage.style.display = 'none';
    statusMessage.className = 'status';
}

// ============================================
// 10. INIT
// ============================================
console.log('🎬 AI Video Studio Pro loaded!');
console.log('📌 Features: Image-to-Video with Audio');
console.log('🎵 Models: Veo (Best), Wan (Good), Seedance (Fast)');
console.log('💡 Upload an image and generate video with sound!');

showStatus('🎬 Upload an image and describe the motion to generate a video with audio!', 'info');

setTimeout(() => {
    if (statusMessage.className === 'status info') {
        hideStatus();
    }
}, 5000);