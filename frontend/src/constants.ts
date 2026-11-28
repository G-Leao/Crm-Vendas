export const ATT_STATUS: Record<string, string> = {
  NOVO_CONTATO: 'Novo contato', EM_ATENDIMENTO: 'Em atendimento', INTERESSADO: 'Interessado',
  AGUARDANDO_DECISAO: 'Aguardando decisão', VENDA_REALIZADA: 'Venda realizada', SEM_INTERESSE: 'Sem interesse',
};
export const OPP_STATUS: Record<string, string> = {
  NOVA: 'Novas oportunidades', EM_NEGOCIACAO: 'Em negociação', AGUARDANDO_RETORNO: 'Aguardando retorno', CONCLUIDA: 'Venda concluída', PERDIDA: 'Perdidas',
};
export const PRIORITY: Record<string, string> = { BAIXA: 'Baixa', MEDIA: 'Média', ALTA: 'Alta' };
export const SALE_STATUS: Record<string, string> = { PENDENTE: 'Pendente', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada' };
export const PAYMENTS = ['Dinheiro', 'Pix', 'Cartão de crédito', 'Cartão de débito', 'Boleto', 'Outro'];
export const EVENT_TYPE: Record<string, string> = {
  RETORNO_CLIENTE: 'Retorno de cliente', OPORTUNIDADE_FUTURA: 'Oportunidade futura', REUNIAO: 'Reunião', ATENDIMENTO_AGENDADO: 'Atendimento agendado', LEMBRETE: 'Lembrete personalizado',
};
