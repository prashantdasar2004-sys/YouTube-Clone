const twilio = require("twilio");

const isTwilioConfigured = () =>
  Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );

let cachedClient = null;

const getTwilioClient = () => {
  if (!cachedClient) {
    cachedClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }
  return cachedClient;
};

const sendSmsOtp = async (toPhone, otp) => {
  const client = getTwilioClient();
  return client.messages.create({
    body: `Your YouTube Clone verification OTP is ${otp}. Valid for 5 minutes.`,
    from: process.env.TWILIO_PHONE_NUMBER,
    to: toPhone,
  });
};

module.exports = {
  isTwilioConfigured,
  sendSmsOtp,
};
