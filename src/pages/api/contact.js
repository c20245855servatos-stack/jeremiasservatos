import { Resend } from "resend";
import { RESEND_API_KEY, CONTACT_TO_EMAIL } from "astro:env/server";

export const prerender = false;

function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character]);
}

export async function POST({ request, redirect }) {
    const formData = await request.formData();

    if (formData.get("website")) {
        return redirect("/?contact=sent#contact", 303);
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
        !name ||
        !emailLooksValid ||
        !message ||
        name.length > 100 ||
        message.length > 2000
    ) {
        return redirect("/?contact=error#contact", 303);
    }

    if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) {
        console.error("Missing RESEND_API_KEY or CONTACT_TO_EMAIL");
        return redirect("/?contact=error#contact", 303);
    }

    const resend = new Resend(RESEND_API_KEY);
    const { error } = await resend.emails.send({
        from: "Website Contact <onboarding@resend.dev>",
        to: CONTACT_TO_EMAIL,
        replyTo: email,
        subject: "New website contact message",
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background-color:#e0f2fe;font-family:Arial,Helvetica,sans-serif;color:#172554;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#ffffff;border:4px solid #1e40af;box-shadow:8px 8px 0 #1e40af;">
      <tr>
        <td style="padding:32px;">
          <p style="margin:0 0 12px;color:#0369a1;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">Website contact</p>
          <h1 style="margin:0 0 24px;color:#1e40af;font-size:28px;line-height:1.2;">You have a new message</h1>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
            <tr>
              <td style="padding:12px 0;border-top:1px solid #bae6fd;color:#0369a1;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Name</td>
              <td style="padding:12px 0;border-top:1px solid #bae6fd;color:#172554;font-size:15px;text-align:right;">${escapeHtml(name)}</td>
            </tr>
            <tr>
              <td style="padding:12px 0;border-top:1px solid #bae6fd;color:#0369a1;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Email</td>
              <td style="padding:12px 0;border-top:1px solid #bae6fd;font-size:15px;text-align:right;"><a href="mailto:${escapeHtml(email)}" style="color:#1d4ed8;">${escapeHtml(email)}</a></td>
            </tr>
          </table>
          <h2 style="margin:24px 0 10px;color:#1e40af;font-size:16px;">Message</h2>
          <div style="padding:16px;background-color:#f0f9ff;border-left:4px solid #0ea5e9;color:#172554;font-size:15px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(message)}</div>
          <p style="margin:24px 0 0;color:#475569;font-size:13px;">Reply directly to this email to respond to ${escapeHtml(name)}.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    });

    if (error) {
        console.error(error);
        return redirect("/?contact=error#contact", 303);
    }

    return redirect("/?contact=sent#contact", 303);
}
