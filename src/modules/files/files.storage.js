const VALIDADE_DO_LINK = 60; // segundos: o bucket continua privado

// O Supabase devolve { data, error } em vez de lançar; aqui o erro vira exceção.
function conferir({ data, error }) {
  if (error) throw new Error(`Storage: ${error.message}`, { cause: error });
  return data;
}

export function storageSupabase(supabase, bucket) {
  const pasta = () => supabase.storage.from(bucket);

  return {
    enviar: async (caminho, buffer, tipo) =>
      conferir(await pasta().upload(caminho, buffer, { contentType: tipo })),
    linkDownload: async (caminho, nome) =>
      conferir(await pasta().createSignedUrl(caminho, VALIDADE_DO_LINK, { download: nome })).signedUrl,
    linkPrevia: async (caminho) =>
      conferir(await pasta().createSignedUrl(caminho, VALIDADE_DO_LINK)).signedUrl,
    apagar: async (caminho) => conferir(await pasta().remove([caminho])),
    verificar: async () => conferir(await supabase.storage.getBucket(bucket)),
    async criarBucketSeFaltar() {
      const { error } = await supabase.storage.getBucket(bucket);
      if (!error || !/not found/i.test(error.message)) return false;
      conferir(await supabase.storage.createBucket(bucket, { public: false }));
      return true;
    },
  };
}
