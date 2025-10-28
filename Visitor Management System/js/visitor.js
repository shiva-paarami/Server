let cameraStream = null;

let visitorData = {
    mobile: '',
    isRepeat: false,
    profile: null,
    gadgets: []
};

let otpTimerInterval;
let stream = null;

function initVisitorSystem() {
    // const mobileInput = document.createElement('div');
    // mobileInput.innerHTML = `
    //     <div class="form-group">
    //         <label for="visitor-mobile">Mobile Number</label>
    //         <input type="text" id="visitor-mobile" required pattern="[0-9]{10}" title="Please enter a 10-digit mobile number">
    //         <button type="button" id="send-otp-btn">Send OTP</button>
    //     </div>
    // `;

    // document.getElementById('visitor-form-section').prepend(mobileInput.firstElementChild);

    document.getElementById('send-otp-btn').addEventListener('click', sendOTP);
    document.getElementById('otp-form').addEventListener('submit', verifyOTP);
    document.getElementById('visitor-form').addEventListener('submit', submitVisitorForm);
    document.getElementById('purpose').addEventListener('change', togglePurposeOther);
    document.getElementById('gadget-input').addEventListener('keydown', handleGadgetInput);
    document.getElementById('print-badge').addEventListener('click', printBadge);
    document.getElementById('new-visitor').addEventListener('click', resetForm);

    loadHosts();

    // Initialize camera functionality
    initCameraFunctionality();

        // Host selection tracking initialize karo
    initHostSelection();
    
    // Form field changes pe preview update karo
    initFormPreview();
}

function initFormPreview() {
    // Jab bhi form fields change hon, preview update karo
    const fieldsToWatch = ['name', 'organization', 'purpose'];
    
    fieldsToWatch.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('input', updateFormPreview);
        }
    });
}

function updateFormPreview() {
    // Update preview based on form values
    const previewFields = {
        'name': 'preview-name',
        'organization': 'preview-org',
        'purpose': 'preview-purpose'
    };
    
    for (const [inputId, previewId] of Object.entries(previewFields)) {
        const inputField = document.getElementById(inputId);
        const previewField = document.getElementById(previewId);
        
        if (inputField && previewField) {
            previewField.textContent = inputField.value || '-';
        }
    }
    
    // Time preview update karo
    const timePreview = document.getElementById('preview-time');
    if (timePreview) {
        timePreview.textContent = new Date().toLocaleTimeString();
    }
}

function sendOTP() {
    const mobileInput = document.getElementById('visitor-mobile');
    const mobile = mobileInput ? mobileInput.value : '';
    
    if (!mobile || mobile.length !== 10) {
        alert('Please enter a valid 10-digit mobile number');
        return;
    }
    

    visitorData.mobile = mobile;

    // Show loading state
    const sendOtpBtn = document.getElementById('send-otp-btn');
    const originalText = sendOtpBtn.textContent;
    sendOtpBtn.textContent = 'Sending...';
    sendOtpBtn.disabled = true;

    // Call API to send OTP
    fetch('http://localhost:3001/api/visitors/send-otp', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ mobile })
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Show OTP section
                document.getElementById('otp-section').classList.remove('hidden');
                startOTPTimer();

                // In development, we'll simulate receiving the OTP
                setTimeout(() => {
                    alert(`DEMO: Your OTP would be sent via SMS. For testing, use any 6-digit code (like 123456).`);
                }, 1000);
            } else {
                alert('Failed to send OTP: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to send OTP. Please check if the server is running on port 3001.');
        })
        .finally(() => {
            sendOtpBtn.textContent = originalText;
            sendOtpBtn.disabled = false;
        });
}

function startOTPTimer() {
    let timeLeft = 300; // 5 minutes in seconds
    const timerElement = document.getElementById('timer');

    // Clear any existing timer
    if (otpTimerInterval) {
        clearInterval(otpTimerInterval);
    }

    otpTimerInterval = setInterval(() => {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;

        timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        if (timeLeft <= 0) {
            clearInterval(otpTimerInterval);
            alert('OTP has expired. Please request a new one.');
            document.getElementById('otp-section').classList.add('hidden');
        }

        timeLeft--;
    }, 1000);
}

function verifyOTP(e) {
    e.preventDefault();
    const otp = document.getElementById('otp').value;

    if (!otp || otp.length !== 6) {
        alert('Please enter a valid 6-digit OTP');
        return;
    }

    // Call API to verify OTP
    fetch('http://localhost:3001/api/visitors/verify-otp', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            mobile: visitorData.mobile,
            otp: otp
        })
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                clearInterval(otpTimerInterval);
                document.getElementById('otp-section').classList.add('hidden');

                // If it's a repeat visitor, pre-fill the form
                if (data.isRepeat && data.profile) {
                    visitorData.isRepeat = true;
                    visitorData.profile = data.profile;

                    document.getElementById('name').value = data.profile.name;
                    document.getElementById('organization').value = data.profile.organization;
                    document.getElementById('id-type').value = data.profile.id_type;
                    document.getElementById('id-number').value = data.profile.id_number;

                    alert('Repeat visitor detected. Profile loaded.');
                }
            } else {
                alert('OTP verification failed: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to verify OTP. Please try again.');
        });
}

// function loadHosts() {
//     // In a real application, this would come from the server
//     const hosts = [
//         { id: 1, name: 'John Smith', department: 'HR' },
//         { id: 2, name: 'Prasad Gore', department: 'IT' },
//         { id: 3, name: 'Michael Brown', department: 'Finance' },
//         { id: 4, name: 'Emily Davis', department: 'Marketing' },
//         { id: 5, name: 'David Wilson', department: 'Operations' }
//     ];

//     const hostSelect = document.getElementById('host');
//     hostSelect.innerHTML = '<option value="">Select Host</option>';

//     hosts.forEach(host => {
//         const option = document.createElement('option');
//         option.value = host.id;
//         option.textContent = `${host.name} (${host.department})`;
//         hostSelect.appendChild(option);
//     });
// }


function loadHosts() {
    console.log("Loading hosts from server...");
    
    // Server se hosts fetch karo
    fetch('http://localhost:3001/api/admin/hosts')
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            console.log("Hosts data received:", data);
            if (data.success) {
                populateHostDropdown(data.hosts);
            } else {
                console.error('Server returned error:', data.message);
                useFallbackHosts();
            }
        })
        .catch(error => {
            console.error('Error loading hosts from server:', error);
            // Fallback hosts use karo
            useFallbackHosts();
        });
}

function populateHostDropdown(hosts) {
    const hostSelect = document.getElementById('host');
    if (!hostSelect) {
        console.error('Host select element not found');
        return;
    }
    
    // Clear existing options
    hostSelect.innerHTML = '<option value="">Select Host Person</option>';
    
    // Add hosts from server
    hosts.forEach(host => {
        const option = document.createElement('option');
        option.value = host.id;
        option.textContent = `${host.name} (${host.department})`;
        hostSelect.appendChild(option);
    });
    
    console.log(`Loaded ${hosts.length} hosts into dropdown`);
}

function useFallbackHosts() {
    console.log("Using fallback hosts");
    const fallbackHosts = [
        { id: 1, name: 'John Smith', department: 'HR' },
        { id: 2, name: 'Prasad Gore', department: 'IT' },
        { id: 3, name: 'Michael Brown', department: 'Finance' },
        { id: 4, name: 'Emily Davis', department: 'Marketing' },
        { id: 5, name: 'David Wilson', department: 'Operations' }
    ];
    
    populateHostDropdown(fallbackHosts);
}

function togglePurposeOther() {
    const purpose = document.getElementById('purpose').value;
    const otherInput = document.getElementById('purpose-other');

    if (purpose === 'other') {
        otherInput.classList.remove('hidden');
        otherInput.required = true;
    } else {
        otherInput.classList.add('hidden');
        otherInput.required = false;
        otherInput.value = '';
    }
}

function handleGadgetInput(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        const gadgetInput = document.getElementById('gadget-input');
        const gadget = gadgetInput.value.trim();

        if (gadget) {
            addGadget(gadget);
            gadgetInput.value = '';
        }
    }
}

function addGadget(gadget) {
    if (visitorData.gadgets.includes(gadget)) return;

    visitorData.gadgets.push(gadget);

    const chip = document.createElement('div');
    chip.className = 'gadget-chip';
    chip.innerHTML = `
        ${gadget}
        <span class="remove" data-gadget="${gadget}">×</span>
    `;

    document.getElementById('gadgets-container').appendChild(chip);

    chip.querySelector('.remove').addEventListener('click', function () {
        const gadgetToRemove = this.getAttribute('data-gadget');
        visitorData.gadgets = visitorData.gadgets.filter(g => g !== gadgetToRemove);
        chip.remove();
    });
}

function submitVisitorForm(e) {
    e.preventDefault();

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        alert('Please login again');
        window.location.reload();
        return;
    }

    const visitData = {
        mobile: visitorData.mobile,
        name: document.getElementById('name').value,
        organization: document.getElementById('organization').value,
        idType: document.getElementById('id-type').value,
        idNumber: document.getElementById('id-number').value,
        host: document.getElementById('host').value,
        purpose: document.getElementById('purpose').value === 'other'
            ? document.getElementById('purpose-other').value
            : document.getElementById('purpose').options[document.getElementById('purpose').selectedIndex].text,
        gadgets: visitorData.gadgets,
        vehicle: document.getElementById('vehicle').value,
        gate: currentUser.gate,
        photoData: document.getElementById('photo-data')?.value || null
    };

    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Processing...';
    submitBtn.disabled = true;

    // Call API to create visit
    fetch('http://localhost:3001/api/visitors/create-visit', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(visitData)
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Generate badge
                generateBadge(visitData, data.visitId, data.timeIn);

                // Show badge section
                document.getElementById('visitor-form-section').classList.add('hidden');
                document.getElementById('badge-section').classList.remove('hidden');
            } else {
                alert('Failed to create visit: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to create visit. Please try again.');
        })
        .finally(() => {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        });
}

function generateBadge(visitData, visitId, timeIn) {
    document.getElementById('badge-name').textContent = visitData.name;
    document.getElementById('badge-org').textContent = visitData.organization;

    const hostSelect = document.getElementById('host');
    const hostName = hostSelect.options[hostSelect.selectedIndex].text;
    document.getElementById('badge-host').textContent = hostName;

    document.getElementById('badge-purpose').textContent = visitData.purpose;
    document.getElementById('badge-timein').textContent = new Date(timeIn).toLocaleString();

    const validUntil = new Date(timeIn);
    validUntil.setHours(validUntil.getHours() + 8); // Valid for 8 hours
    document.getElementById('badge-validuntil').textContent = validUntil.toLocaleString();

    document.getElementById('badge-visitid').textContent = visitId;

    // Display captured photo if available
    const photoData = document.getElementById('photo-data')?.value;
    if (photoData) {
        document.getElementById('badge-photo').innerHTML = `<img src="${photoData}" width="100" height="100" style="object-fit: cover;">`;
    } else {
        document.getElementById('badge-photo').innerHTML = '<div style="width:100px;height:100px;background:#ddd;display:flex;align-items:center;justify-content:center;">No Photo</div>';
    }

    // Simulate QR code
    document.getElementById('badge-qr').innerHTML = `
        <div style="width:100px;height:100px;background:#fff;display:flex;align-items:center;justify-content:center;border:1px solid #ccc;">
            <div style="text-align:center;">
                <div style="font-size:10px;">QR CODE</div>
                <div style="font-size:8px;">${visitId}</div>
            </div>
        </div>
    `;
}

function printBadge() {
    // Store the original body content
    const originalBody = document.body.innerHTML;

    // Get the badge content
    const badgeContent = document.getElementById('badge').outerHTML;

    // Create a print-friendly version
    const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Visitor Badge</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    margin: 0;
                    padding: 20px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    min-height: 100vh;
                }
                #badge {
                    border: 2px solid #000;
                    border-radius: 10px;
                    padding: 20px;
                    width: 400px;
                    background: white;
                    box-shadow: 0 0 10px rgba(0,0,0,0.1);
                }
                .badge-header {
                    text-align: center;
                    margin-bottom: 15px;
                    border-bottom: 2px solid #007bff;
                    padding-bottom: 10px;
                }
                .badge-header h3 {
                    margin: 0;
                    color: #007bff;
                    font-size: 24px;
                }
                .badge-content {
                    display: flex;
                    margin-bottom: 15px;
                }
                #badge-photo {
                    width: 100px;
                    height: 100px;
                    border: 1px solid #ddd;
                    margin-right: 15px;
                    background-color: #f4f4f4;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                #badge-photo img {
                    max-width: 100%;
                    max-height: 100%;
                }
                .badge-details {
                    flex: 1;
                }
                .badge-details p {
                    margin: 5px 0;
                }
                .badge-footer {
                    text-align: center;
                    border-top: 1px solid #ddd;
                    padding-top: 15px;
                }
                #badge-qr {
                    width: 100px;
                    height: 100px;
                    margin: 0 auto 10px;
                    background-color: #f4f4f4;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 1px solid #ccc;
                }
                @media print {
                    body {
                        padding: 0;
                    }
                    #badge {
                        box-shadow: none;
                        border: 2px solid #000;
                    }
                }
            </style>
        </head>
        <body>
            ${badgeContent}
        </body>
        </html>
    `;

    // Open print window
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();

    // Wait for images to load before printing
    printWindow.onload = function () {
        printWindow.focus();
        printWindow.print();
    };
}

function resetForm() {
    document.getElementById('visitor-form').reset();
    document.getElementById('gadgets-container').innerHTML = '';
    document.getElementById('badge-section').classList.add('hidden');
    document.getElementById('visitor-form-section').classList.remove('hidden');

    // Reset camera if active
    stopCamera();
    resetCameraUI();

    // Reset visitor data but keep mobile
    const mobile = visitorData.mobile;
    visitorData = {
        mobile: mobile,
        isRepeat: false,
        profile: null,
        gadgets: []
    };

    // Clear mobile field for new visitor
    document.getElementById('visitor-mobile').value = '';
}

// ==================== CAMERA FUNCTIONALITY ====================

function initCameraFunctionality() {
    const startCameraBtn = document.getElementById('start-camera');
    const capturePhotoBtn = document.getElementById('capture-photo');
    const retakePhotoBtn = document.getElementById('retake-photo');

    if (startCameraBtn) {
        startCameraBtn.addEventListener('click', startCamera);
    }

    if (capturePhotoBtn) {
        capturePhotoBtn.addEventListener('click', capturePhoto);
    }

    if (retakePhotoBtn) {
        retakePhotoBtn.addEventListener('click', retakePhoto);
    }

    // Clean up camera when leaving the page
    window.addEventListener('beforeunload', stopCamera);
}
function startCamera() {
    // First check if elements exist
    const video = document.getElementById('video');
    const startCameraBtn = document.getElementById('start-camera');
    const capturePhotoBtn = document.getElementById('capture-photo');
    const cameraPreview = document.getElementById('camera-preview');
    
    if (!video || !cameraPreview) {
        console.error('Camera elements not found');
        alert('Camera functionality not available.');
        return;
    }
    
    // Show loading state
    if (startCameraBtn) {
        startCameraBtn.textContent = 'Starting...';
        startCameraBtn.disabled = true;
    }
    
    // Request camera access
    navigator.mediaDevices.getUserMedia({ 
        video: { 
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 }
        }, 
        audio: false 
    })
    .then(stream => {
        window.cameraStream = stream;
        video.srcObject = stream;
        cameraPreview.classList.remove('hidden');
        if (startCameraBtn) startCameraBtn.classList.add('hidden');
        if (capturePhotoBtn) capturePhotoBtn.classList.remove('hidden');
    })
    .catch(error => {
        console.error('Error accessing camera:', error);
        alert('Unable to access camera. Please check permissions and try again.');
        
        // Reset button state
        if (startCameraBtn) {
            startCameraBtn.textContent = 'Start Camera';
            startCameraBtn.disabled = false;
        }
    });
}

// async function startCamera() {
//     try {
//         // Request camera access
//         stream = await navigator.mediaDevices.getUserMedia({
//             video: {
//                 facingMode: 'user', // Use front camera
//                 width: { ideal: 1280 },
//                 height: { ideal: 720 }
//             },
//             audio: false
//         });

//         const video = document.getElementById('video');
//         const startCameraBtn = document.getElementById('start-camera');
//         const capturePhotoBtn = document.getElementById('capture-photo');
//         const cameraPreview = document.getElementById('camera-preview');

//         video.srcObject = stream;
//         cameraPreview.classList.remove('hidden');
//         startCameraBtn.classList.add('hidden');
//         capturePhotoBtn.classList.remove('hidden');

//     } catch (error) {
//         console.error('Error accessing camera:', error);
//         alert('Unable to access camera. Please check permissions and try again.');

//         // Fallback to file input
//         const photoCaptureContainer = document.getElementById('photo-capture-container');
//         if (photoCaptureContainer) {
//             photoCaptureContainer.innerHTML = `
//                 <input type="file" id="photo" accept="image/*" capture="camera">
//                 <p style="color: #666; font-size: 0.9rem; margin-top: 5px;">
//                     Camera access denied. Please use file upload instead.
//                 </p>
//             `;
//         }
//     }
// }

function capturePhoto() {
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const capturedPhoto = document.getElementById('captured-photo');
    const photoPreview = document.getElementById('photo-preview');
    const cameraPreview = document.getElementById('camera-preview');
    const capturePhotoBtn = document.getElementById('capture-photo');
    const retakePhotoBtn = document.getElementById('retake-photo');
    const photoData = document.getElementById('photo-data');
    
    // Check if elements exist
    if (!video || !canvas || !capturedPhoto) {
        console.error('Camera elements not found');
        alert('Camera initialization failed. Please try again.');
        return;
    }
    
    // Check if video is ready
    if (video.videoWidth === 0 || video.videoHeight === 0) {
        console.error('Video not ready');
        alert('Camera is not ready. Please wait a moment and try again.');
        return;
    }
    
    try {
        // Set canvas dimensions to match video
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Draw current video frame to canvas
        const context = canvas.getContext('2d');
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Compress image before converting to data URL
        const imageData = compressImage(canvas, 0.7); // 0.7 = 70% quality
        
        // Display captured photo
        capturedPhoto.src = imageData;
        if (photoPreview) photoPreview.classList.remove('hidden');
        if (cameraPreview) cameraPreview.classList.add('hidden');
        if (capturePhotoBtn) capturePhotoBtn.classList.add('hidden');
        if (retakePhotoBtn) retakePhotoBtn.classList.remove('hidden');
        
        // Store the image data for form submission
        if (photoData) photoData.value = imageData;
        
        // Stop camera stream
        stopCamera();
    } catch (error) {
        console.error('Error capturing photo:', error);
        alert('Error capturing photo. Please try again.');
    }
}

function compressImage(canvas, quality) {
    // Reduce image size by lowering quality and dimensions
    const maxWidth = 800;
    const maxHeight = 600;

    let width = canvas.width;
    let height = canvas.height;

    // Calculate new dimensions while maintaining aspect ratio
    if (width > height) {
        if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
        }
    } else {
        if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
        }
    }

    // Create a temporary canvas for resizing
    const resizedCanvas = document.createElement('canvas');
    const resizedContext = resizedCanvas.getContext('2d');
    resizedCanvas.width = width;
    resizedCanvas.height = height;

    // Draw the resized image
    resizedContext.drawImage(canvas, 0, 0, width, height);

    // Convert to data URL with specified quality
    return resizedCanvas.toDataURL('image/jpeg', quality);
}

// Update the submitVisitorForm function to handle large payloads better
function submitVisitorForm(e) {
    e.preventDefault();

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        alert('Please login again');
        window.location.reload();
        return;
    }

    const visitData = {
        mobile: visitorData.mobile,
        name: document.getElementById('name').value,
        organization: document.getElementById('organization').value,
        idType: document.getElementById('id-type').value,
        idNumber: document.getElementById('id-number').value,
        host: document.getElementById('host').value,
        purpose: document.getElementById('purpose').value === 'other'
            ? document.getElementById('purpose-other').value
            : document.getElementById('purpose').options[document.getElementById('purpose').selectedIndex].text,
        gadgets: visitorData.gadgets,
        vehicle: document.getElementById('vehicle').value,
        gate: currentUser.gate
    };

    // Only include photoData if it's not too large
    const photoDataValue = document.getElementById('photo-data')?.value;
    if (photoDataValue && photoDataValue.length < 1000000) { // Only include if less than 1MB
        visitData.photoData = photoDataValue;
    } else if (photoDataValue) {
        console.warn('Photo too large, skipping upload');
        alert('Photo is too large and will not be uploaded. Please capture a smaller image.');
    }

    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Processing...';
    submitBtn.disabled = true;

    // Call API to create visit
    fetch('http://localhost:3001/api/visitors/create-visit', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(visitData)
    })
        .then(response => {
            if (!response.ok) {
                // Handle different error types
                if (response.status === 413) {
                    throw new Error('Payload too large. Please try with a smaller photo.');
                }
                throw new Error(`Server error: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.success) {
                // Generate badge
                generateBadge(visitData, data.visitId, data.timeIn);

                // Show badge section
                document.getElementById('visitor-form-section').classList.add('hidden');
                document.getElementById('badge-section').classList.remove('hidden');
            } else {
                alert('Failed to create visit: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            if (error.message.includes('Payload too large')) {
                // Retry without the photo
                delete visitData.photoData;
                alert('Photo is too large. Submitting without photo...');

                // Retry the request without the photo
                fetch('http://localhost:3001/api/visitors/create-visit', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(visitData)
                })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            generateBadge(visitData, data.visitId, data.timeIn);
                            document.getElementById('visitor-form-section').classList.add('hidden');
                            document.getElementById('badge-section').classList.remove('hidden');
                        } else {
                            alert('Failed to create visit: ' + data.message);
                        }
                    })
                    .catch(retryError => {
                        console.error('Retry error:', retryError);
                        alert('Failed to create visit. Please try again.');
                    });
            } else {
                alert('Failed to create visit. Please try again.');
            }
        })
        .finally(() => {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        });
}

function retakePhoto() {
    const photoPreview = document.getElementById('photo-preview');
    const retakePhotoBtn = document.getElementById('retake-photo');
    const startCameraBtn = document.getElementById('start-camera');
    const photoData = document.getElementById('photo-data');
    
    if (photoPreview) photoPreview.classList.add('hidden');
    if (retakePhotoBtn) retakePhotoBtn.classList.add('hidden');
    if (startCameraBtn) startCameraBtn.classList.remove('hidden');
    if (photoData) photoData.value = '';
    
    // Clear the captured photo
    const capturedPhoto = document.getElementById('captured-photo');
    if (capturedPhoto) capturedPhoto.src = '';
    
    // Restart camera
    startCamera();
}

function resetCameraUI() {
    const cameraPreview = document.getElementById('camera-preview');
    const photoPreview = document.getElementById('photo-preview');
    const startCameraBtn = document.getElementById('start-camera');
    const capturePhotoBtn = document.getElementById('capture-photo');
    const retakePhotoBtn = document.getElementById('retake-photo');
    const photoData = document.getElementById('photo-data');

    cameraPreview.classList.add('hidden');
    photoPreview.classList.add('hidden');
    startCameraBtn.classList.remove('hidden');
    capturePhotoBtn.classList.add('hidden');
    retakePhotoBtn.classList.add('hidden');
    photoData.value = '';
}

function stopCamera() {
    if (window.cameraStream) {
        window.cameraStream.getTracks().forEach(track => track.stop());
        window.cameraStream = null;
    }
    
    const video = document.getElementById('video');
    if (video) {
        video.srcObject = null;
    }
}

// Initialize visitor system when security logs in
document.addEventListener('DOMContentLoaded', function () {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser && currentUser.role === 'security') {
        initVisitorSystem();
    }
});

// Add this to your visitor.js
function initHostSelection() {
    const hostSelect = document.getElementById('host');
    if (hostSelect) {
        hostSelect.addEventListener('change', updateHostPreview);
    }
}

function updateHostPreview() {
    const hostSelect = document.getElementById('host');
    const previewHost = document.getElementById('preview-host');
    
    if (hostSelect && previewHost) {
        const selectedOption = hostSelect.options[hostSelect.selectedIndex];
        previewHost.textContent = selectedOption.text || '-';
    }
}

// Initialize host selection tracking
document.addEventListener('DOMContentLoaded', function() {
    initHostSelection();
});