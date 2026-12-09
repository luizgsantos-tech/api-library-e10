//IMPORTAÇÕES
import "dotenv/config";
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { IUserRepository } from "../repositories/IUserRepository.js";

//CLASSE RESPONSÁVEL PELAS OPERAÇÕES DE AUTENTICAÇÃO/CADASTRO DE USUÁRIOS
export class AuthController {
    private userRepository: IUserRepository;//Referência privada do repositório de usuários

    constructor(userRepository: IUserRepository){//Recebe o repositório via injeção de dependência
        this.userRepository = userRepository;//Armazena o repositório na instância da classe
    }

    register = async (req: Request, res: Response): Promise<Response> => {
        try{
            const { name, email, password } = req.body;//Extraindo esses dados do corpo da req.

            if(!name || !email || !password){
                return res.status(400).json({
                    message: "Nome, email e senha são obrigatórios."
                });
            }
            if(password.length < 6){
                return res.status(400).json({
                    message: "A senha deve ter pelo menos 6 caracteres."
                })
            }

            const patternEmail = String(email).trim().toLowerCase();//Padroniza email sem espaços e em minúsculo
            const userAlreadyExists = await this.userRepository.findByEmail(patternEmail);
            
            if(userAlreadyExists){
                return res.status(400).json({
                    message: "Usuário já cadastrado."
                });
            }

            const saltRounds = 10;
            const passwordHash = await bcrypt.hash(password, saltRounds);

            //SALVAR NO BANCO O USUÁRIO COM A SENHA JÁ CRIPTOGRAFADA (HASH)
            const createdUser = await this.userRepository.create({
                name: String(name).trim(),
                email: patternEmail,
                password: passwordHash,
            });

            return res.status(201).json({
                message: "Usuário cadastrado com sucesso.",
                user: {
                    id: createdUser.id,
                    name: createdUser.name,
                    email: createdUser.email,
                    createdAt: createdUser.createdAt
                }
            });

        }catch (error){
            console.error("Erro ao cadastrar usuário:", error);
            return res.status(500).json({
                message:"Erro interno ao cadastrar usuário."
            });
        }
    }

    //CRIAÇÃO DO SISTEMA DE AUTENTICAÇAÕ COM JWT
    login = async (req: Request, res: Response): Promise<Response> => {
        try{
            const { email, password } = req.body;

            //Validação básica de entrada
            if(!email || !password){
                return res.status(400).json({
                    message: "Email e senha são obrigatórios."
                });
            }

            const patternEmail = String(email).trim().toLowerCase();//Padroniza email sem espaços e em minúsculo

            //Busca o usuário pelo email no banco de dados
            const user = await this.userRepository.findByEmail(patternEmail);

            if(!user){
                return res.status(401).json({
                    message:"Email ou senha inválidos."
                })
            }

            //Comparar a senha digitada com o hash (bcrypt) salvo no banco de dados
            const isPasswordValid = await bcrypt.compare(
                String(password),
                user.password
            );

            if(!isPasswordValid){
                return res.status(401).json({
                    message: "Email ou senha inválidos."
                })
            }

            //Configuração JWT
            const jwtSecret = process.env.JWT_SECRET;

            if(!jwtSecret){
                console.error("JWT_SECRET não configurado.");
                return res.status(500).json({
                    message:"Erro de configuração interna do servidor."
                });
            }

            //Gerar um token JWT com os não sensíveis do usuário
            const token = jwt.sign(
                {
                    sub: user.id,
                    email: user.email,
                },

                jwtSecret, {
                    expiresIn:"15m",
                }
            );

            //Retorna o token de acesso e os dados públicos do usuário
            return res.status(200).json({
                message: "Login realizado com sucesso.",
                token,
                user:{
                    id: user.id,
                    name: user.name,
                    email: user.email
                },
            });

        }catch (error){
            console.error("Erro ao realizar login:", error);
            return res.status(500).json({
                message: "Erro interno ao realizar login."
            });
        }
    }
}