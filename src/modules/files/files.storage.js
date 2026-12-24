import { conferir } from '../../lib/supabase.js';

const VALIDADE_DO_LINK = 60; // segundos: o bucket continua privado

export function storageSupabase(db, bucket) {
  const pasta = () => db.storage.from(bucket);

  return {
    enviar: async (caminho, buffer, tipo) =>
      conferir(await pasta().upload(caminho, buffer, { contentType: tipo })),
    linkDownload: async (caminho, nome) =>
      conferir(await pasta().createSignedUrl(caminho, VALIDADE_DO_LINK, { download: nome })).signedUrl,
    apagar: async (caminho) => conferir(await pasta().remove([caminho])),
  };
}
