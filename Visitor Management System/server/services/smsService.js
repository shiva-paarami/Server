// Simulated SMS service for development
const otpStore = new Map();

module.exports = {
  sendOTP: (mobile, otp) => {
    console.log(`SIMULATED SMS: OTP ${otp} sent to ${mobile}`);
    
    // Store OTP with expiration (5 minutes)
    otpStore.set(mobile, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes
    });
    
    return Promise.resolve();
  },
  
  verifyOTP: (mobile, otp) => {
    const storedData = otpStore.get(mobile);
    
    if (!storedData) {
      return { success: false, message: 'No OTP requested for this number' };
    }
    
    if (Date.now() > storedData.expiresAt) {
      otpStore.delete(mobile);
      return { success: false, message: 'OTP has expired' };
    }
    
    if (storedData.otp === otp) {
      otpStore.delete(mobile);
      return { success: true, message: 'OTP verified successfully' };
    }
    
    return { success: false, message: 'Invalid OTP' };
  },
  
  // Clean up expired OTPs periodically
  cleanup: () => {
    const now = Date.now();
    for (const [mobile, data] of otpStore.entries()) {
      if (now > data.expiresAt) {
        otpStore.delete(mobile);
      }
    }
  }
};

// Clean up every minute
setInterval(() => {
  module.exports.cleanup();
}, 60 * 1000);