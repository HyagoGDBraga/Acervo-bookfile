export const sessao = {
  get token() { return localStorage.getItem('token'); },
  get nome() { return localStorage.getItem('nome'); },
  salvar({ token, nome }) {
    localStorage.setItem('token', token);
    localStorage.setItem('nome', nome);
  },
  limpar() {
    localStorage.removeItem('token');
    localStorage.removeItem('nome');
  },
};
