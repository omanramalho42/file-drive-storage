const messages: Record<string, string> = {
  form_identifier_not_found: "Não encontramos uma conta com esse e-mail. Confira o endereço usado no File Drive.",
  form_password_incorrect: "Senha incorreta. Tente novamente ou use o código por e-mail.",
  form_code_incorrect: "Código incorreto. Confira o código e tente novamente.",
  verification_expired: "O código expirou. Solicite um novo.",
  verification_failed: "Não foi possível verificar o código. Solicite um novo e tente novamente.",
  too_many_requests: "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.",
  form_password_pwned: "Essa senha apareceu em um vazamento. Escolha outra senha.",
  form_password_length_too_short: "A senha está muito curta. Escolha uma senha mais longa.",
  form_password_validation_failed: "A senha não atende aos requisitos. Escolha uma senha mais forte.",
  form_identifier_exists: "Já existe uma conta com esse e-mail. Use a tela de login.",
  form_param_format_invalid: "Confira o formato dos campos preenchidos.",
  strategy_for_user_invalid: "Este método de entrada não está disponível para sua conta. Tente outro método.",
  strategy_not_enabled: "Este método de entrada ainda não está habilitado.",
  form_strategy_not_supported: "Este método de entrada ainda não está habilitado.",
  external_account_not_found: "Esta conta Google ainda não está vinculada ao seu acesso. Confira o e-mail da conta escolhida.",
  session_exists: "Já existe uma sessão ativa. Volte à tela de login para abrir o Drive.",
}

export class AuthFeedback extends Error {}

export function authErrorMessage(error: unknown, fallback = "Não foi possível continuar. Tente novamente.") {
  if (error instanceof AuthFeedback) return error.message
  if (!error || typeof error !== "object") return fallback
  const record = error as { code?: unknown; errors?: unknown[]; status?: unknown }
  const first = Array.isArray(record.errors) ? record.errors[0] as { code?: unknown } | undefined : undefined
  const code = first?.code ?? record.code
  if (typeof code === "string" && Object.hasOwn(messages, code)) return messages[code]
  if (record.status === 429) return messages.too_many_requests
  return fallback
}

export function checkAuth(result: { error: unknown }) {
  if (result.error) throw result.error
}
