// Ponto único de envio de e-mail. Em desenvolvimento o link aparece no log do servidor.
// Em produção NENHUM link é logado (seria um token vazado): é preciso plugar um provedor aqui
// (Resend, SES, SMTP/nodemailer) antes de a recuperação de senha funcionar de verdade.
export async function sendResetEmail(to: string, link: string) {
  if (process.env.NODE_ENV === 'production') {
    console.warn('[mailer] Provedor de e-mail não configurado: recuperação de senha não enviada.');
    return;
  }
  console.log(`[mailer] Link de redefinição para ${to}: ${link}`);
}
