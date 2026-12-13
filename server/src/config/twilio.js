const twilio = require("twilio");

const isTwilioVerifyConfigured = () =>
  Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID
  );

const isTwilioConfigured = () =>
  Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      (process.env.TWILIO_VERIFY_SERVICE_SID || process.env.TWILIO_PHONE_NUMBER)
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
  if (isTwilioVerifyConfigured()) {
    return client.verify.v2
      .services(process.env.TWILIO_VERIFY_SERVICE_SID)
      .verifications.create({
        to: toPhone,
        channel: "sms",
      });
  }

  return client.messages.create({
    body: `Your YouTube Clone verification OTP is ${otp}. Valid for 5 minutes.`,
    from: process.env.TWILIO_PHONE_NUMBER,
    to: toPhone,
  });
};

const checkSmsVerifyOtp = async (toPhone, code) => {
  const client = getTwilioClient();
  const check = await client.verify.v2
    .services(process.env.TWILIO_VERIFY_SERVICE_SID)
    .verificationChecks.create({
      to: toPhone,
      code,
    });
  return check.status === "approved";
};

module.exports = {
  isTwilioConfigured,
  isTwilioVerifyConfigured,
  sendSmsOtp,
  checkSmsVerifyOtp,
};
