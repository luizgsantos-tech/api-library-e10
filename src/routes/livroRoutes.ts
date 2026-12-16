//IMPORTA O MÉTODO ROUTER DO EXPRESS (GERENCIAR ROTAS)
import { Router } from "express";

//IMPORTA O CONTROLLER E REPOSITÓRIOS DE LIVROS
import LivroController from "../controllers/livroController.js";
import type { ILivroRepository } from "../repositories/ILivroRepository.js";
import { MongoLivroRepository } from "../repositories/MongoLivroRepository.js";
import { PostgresLivroRepository } from "../repositories/PostgresLivroRepository.js";

//IMPORTA O MIDDLEWARE (VALIDAÇÃO DE DADOS E PROTEÇÃO DE ROTAS)
import { validarDados } from "../middlewares/dataValidator.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

//IMPORTA OS SCHEMAS DO ZOD (VALIDADOR)
import { criarLivroValidator, atualizarLivroValidator } from "../validators/livroValidator.js";


//INICIALIZAR O GERENCIADOR DE ROTAS DO EXPRESS
const router = Router();

//INJEÇÃO DE DEPENDÊNCIA: INSTANCIA O REPOSITÓRIO E INJETA NO CONTROLER
const livroRepository:ILivroRepository =
    process.env.DB_TYPE === "postgres"
    ? new PostgresLivroRepository()
    : new MongoLivroRepository;

const livroController = new LivroController(livroRepository);

//1º - ROTAS FIXAS E DE BUSCA
router.get("/livros", (req, res) => livroController.listar(req,res));
router.get("/livros/busca", (req, res) => livroController.buscarPorFiltro(req, res));

//2º - ROTAS DE BUSCA COM PARÂMETRO DINÂMICO
router.get("/livros/:id", (req, res) => livroController.buscarPorId(req, res));

//3º - ROTAS DE ESCRITA E REMOÇÃO (ESTÁTICAS E DINÂMICAS)
router.post("/livros", authMiddleware, validarDados(criarLivroValidator), (req, res) => livroController.cadastrar(req, res));
router.put("/livros/:id", authMiddleware, validarDados(criarLivroValidator), (req, res) => livroController.atualizar(req as any, res));
router.patch("/livros/:id", authMiddleware, validarDados(atualizarLivroValidator), (req, res) => livroController.atualizarParcial(req as any, res));
router.delete("/livros/:id", authMiddleware, (req, res) => livroController.deletar(req as any, res));

//EXPORTA AS ROTAS CONFIGURADAS PARA SEREM USADAS NO APP.TS
export default router;