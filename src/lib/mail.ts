/**
 * Email boundary. Sends through Resend when RESEND_API_KEY is set. Without it,
 * in development the message is printed to the server console so flows like
 * password reset can be tested locally; in production it reports failure
 * rather than pretending the email went out.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n[dev email] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
      return true;
    }
    console.error("RESEND_API_KEY is not set; cannot send email.");
    return false;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Portfolio OS <onboarding@resend.dev>",
      to,
      subject,
      text,
    }),
  });
  return res.ok;
}
