import "dotenv/config";
import app from "./src/app.js";
import conectaNaDatabase from "./src/config/dbConnectMongo.js";
import prisma from "./src/config/dbConnectPostgres.js"; //Adicionar o arquivo de conexão ao Postgres

const porta = process.env.PORT || 3000;
const dbType = (process.env.DB_TYPE || "mongo").toLowerCase(); //Processar a variável DB_TYPE

async function inicializarServidor(){

      try{//Verificar qual o tipo de banco ativo e conectar à ele
        if(dbType === "postgres"){
          await prisma.$connect();
          console.log("Conexão com o PostgreSQL realizado com sucesso!");
        }else{
          const conexao = await conectaNaDatabase();

          console.log("Conexão com o MongoDB realizada com sucesso!");

          conexao.on("error", (erro) => {
            console.error("Erro ao conectar com o MongoDB:", erro);
          });
        }

        //Atualização da mensagem de conexão com o banco de dados
        app.listen(porta, () => {
        console.log("Servidor em execução na porta ${porta} utilizando [${dbType.toUpperCase()}]...");
        });
        

    } catch (erro) {
      console.error("Falha ao inicializar o servidor ou banco de dados:", erro);
      process.exit(1);
    }

}

inicializarServidor();