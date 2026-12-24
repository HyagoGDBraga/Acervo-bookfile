// Erro que pode ser mostrado ao usuário, com o status HTTP correspondente.
export class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// O banco recusou um registro repetido. Cada serviço decide a mensagem.
export class ErroDuplicado extends Error {}
