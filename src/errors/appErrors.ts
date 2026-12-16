//Classe representar erros operacionais/HTTP controlados pela aplicação
export class AppErrors extends Error{
    public readonly statusCode: number;//400 - Bad Request,401,404,409
    public readonly isOperacional:Boolean;

    constructor(mensagem: string, statusCode = 400){
        super(mensagem);

        this.statusCode = statusCode;
        this.isOperacional = true;

        this.name = "AppErrors";

        Error.captureStackTrace(this, this.constructor);
    }
}