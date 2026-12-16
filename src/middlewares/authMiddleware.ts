import "dotenv/config";
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import { rlsStorage } from "../config/dbConnectPostgres.js";

//Entender a tipagem global do Request do Express para incluir userId
declare global{
    namespace Express {
        interface Request{
            userId?: string;
        }
    }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void{
    //Captura do cabeçalho Authorization
    const authHeader = req.headers.authorization;

    if(!authHeader) {
        res.status(401).json({
            message: "Token de autenticação não fornecido."
        });
        return;
    }

    const parts = authHeader.split(" ");
    const [scheme, token] = parts;

    if(parts.length !== 2 || scheme !== "Bearer" || !token){
        res.status(401).json({
            message: "Token mal formato. Use o padrão: Bearer <token>."
        });

        return;
    }

    //ASSOCIAÇÃO COM O JWT AUTHENTICATION
    const jwtSecret = process.env.JWT_SECRET;

    if(!jwtSecret){
        console.error("JWT_SECRET não configurado.");

        res.status(500).json({
            message:"Erro de configuração interna do servidor."
        });

        return;
    }

    try{
        const decoded = jwt.verify(token, jwtSecret) as JwtPayload | string;

        if(typeof decoded === "string" || !decoded.sub){
            res.status(401).json({
                message: "Token inválido."
            });

            return;
        }

        //Injetar o ID do usuário (decoded.sub) na requisição para ser utilizado nos controllers seguintes
        req.userId = decoded.sub;

        //Propagar o userId para todas as chamadas da requsição
        rlsStorage.run(decoded.sub, () => {
            next();
        })
        
    }catch (error){
        res.status(401).json({
            message:"Token inválido ou expirado."
        })
    }
}