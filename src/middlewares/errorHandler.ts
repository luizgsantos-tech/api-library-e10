import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppErrors } from "../errors/appErrors.js";

//Contrato para padronização de respostas de erro relacionadas ao ZOD (validação de dados)
interface ErrorResponseBody{
    mensagem: string;
    erros?: Array<{
        campo: string;
        mensagem: string;
    }>;
}

//Contrato para padronização de respostas de erro relacionadas ao Prisma
interface PrismaError{
    code?: string; //Exemplos: "P2025", "P2003"...
    name?:string; //Exemplos: "PrismaClientValidationError", "TokenExpiredError"
    meta?:{target?: string[] | string;} // Metadados retornados pelo banco
    cause?:string; //Motivo detalhado retornado pelo Prisma
}

export function notFoundHandler(req: Request, res: Response, next: NextFunction): void{
    next(new AppErrors(`Rota não encontrada: ${req.method} ${req.originalUrl}`, 404))
}

export function errorHandler(err:unknown, req: Request, res: Response, next:NextFunction): void{
    if(err instanceof AppErrors){
        res.status(err.statusCode).json({
            mensagem: err.message
        } satisfies ErrorResponseBody);

        return;
    }

    if(err instanceof SyntaxError && "status" in err &&
        (err as {status?: number}).status === 400 && "body" in err){
            res.status(400).json({
                mensagem: "JSON inválido no corpo da requisição."
            } satisfies ErrorResponseBody);
        
        return;
    }

    if(err instanceof ZodError){
        const errorFormat = err.issues.map((issue) => ({
            campo: issue.path.join("."),
            mensagem: issue.message
        }));

        res.status(400).json({
            mensagem: "Erro de validação de dados.",
            erros:errorFormat
        } satisfies ErrorResponseBody);

        return;
    }

    if(typeof err === "object" && err !== null){
        const prismaErr = err as PrismaError;
        
        //P2002: Código do prisma para violação de chave única (@unique) - Ex.: Email já cadastrado
        if (prismaErr.code === "P2002") {
            const target = prismaErr.meta?.target;
            const campo = Array.isArray(target) ? target.join(", "): target;

            res.status(409).json({
                mensagem: campo
                ? `Já existe um registro cadastrado com este valor de campo: ${campo}.`
                : "Conflito de dados: registro duplicado no banco."
            } satisfies ErrorResponseBody);

            return;
        }

        //P2025: Código do prisma quando um registro não é encontrado em update/delete
        if(prismaErr.code === "P2025") {
            res.status(404).json({
                mensagem: "Registro não encontrado no banco de dados."
            } satisfies ErrorResponseBody);

            return;
        }

        //P2003: Código do prisma para falha de integridade referencial
        if(prismaErr.code === "P2003"){
            res.status(400).json({
                mensagem: "Operação inválida: referência a um registro inexistente."
            } satisfies ErrorResponseBody);

            return;
        }

        //P2023: Código do prisma para tipo de dado inválido na consulta (UUID malformado)
        if(
            prismaErr.code === "P2023" ||
            prismaErr.name === "PrismaClientValidationError"
        ){
            res.status(400).json({
                mensagem: "Formato de identificador ou parâmetro inválido."
            } satisfies ErrorResponseBody);

            return;
        }

        //JWT - Verifica se é um erro de expiração do token do JWT
        if(prismaErr.name === "TokenExpiredError"){
            res.status(401).json({
                mensagem: "Token expirado. Faça login novamente."
            } satisfies ErrorResponseBody);

            return;
        }

        //JWT - Verifica erros no token do JWT (adulteração ou malformação)
        if(prismaErr.name === "JsonWebTokenError"){
            res.status(401).json({
                mensagem: "Token de autenticação inválido."
            } satisfies ErrorResponseBody);

            return;
        }
    }

    //Fallback Final - qualquer erro inesperado não tratado acima cairá aqui
    console.error("[ERRO NÃO TRATADO]:", err);

    res.status(500).json({
        mensagem: "Erro interno do servidor."
    } satisfies ErrorResponseBody);
}