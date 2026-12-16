-- AlterTable
ALTER TABLE "Livro" ADD COLUMN     "userId" TEXT NOT NULL DEFAULT NULLIF(current_setting('app.current_user_id', true),'');

-- AddForeignKey
ALTER TABLE "Livro" ADD CONSTRAINT "Livro_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Ativa e força o RLS mesmo para o dono da tabela
ALTER TABLE "Livro" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Livro" FORCE ROW LEVEL SECURITY;

-- Política única cobrindo SELECT, INSERT, UPDATE e DELETE
CREATE POLICY "rls_livro_all" ON "Livro"
    FOR ALL
    USING ("userId" = NULLIF(current_setting('app.current_user_id', true), ''))
    WITH CHECK ("userId" = NULLIF(current_setting('app.current_user_id', true), ''));
