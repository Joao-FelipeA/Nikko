const calcularIMC = {
    function: () => {},
    declaration: {
        name: "calcularIMC",
        description: "Retorna o IMC do usuario baseado nos dados que o proprio usuario envia",
        parameters: {
            type: "OBJECT",
            properties: {
                peso: {
                    type: "FLOAT",
                    description: "O peso do usuario, no formato XX.XX Quilos"
                },
                altura: {
                    type: "INTEGER",
                    description: "A altura do usuario, no formato YYY centímetros "
                }
            },
            required: ["peso", "altura"]
        }
    }
    
}

const calcularGorduraCorporal = {
    function: () => {},
    declaration: {
        name: "calcularGorduraCorporal",
        description: "Retorna o calculo da gordura corporal do usuario baseado na fórmula de Jackson-Pollock",
        parameters: {
            type: "OBJECT",
            properties: {
                dobras:{
                    type: "INTEGER",
                    description: "Quantidade de dobras que o usuario possui em valor unitario"
                },
                idade:{
                    type: "INTEGER",
                    description: "Idade do usuario"
                }
            },
            required: ["dobras", "idade"]
        }
    }
}

const calcularMassaGorda = {
    function: () => {},
    declaration: {
        name: "calcularMassaGorda",
        description: "Retorna o calculo de massa gorda do usuario",
        parameters:{
            type: "OBJECT",
            properties: {
                gorduraCorporal:{
                    type: "STRING",
                    description: "Gordura corporal do usuario em %"
                },
                peso: {
                    type: "FLOAT",
                    description: "O peso do usuario, no formato XX.XX Quilos"
                }
            },
            required: ["gorduraCorporal", "peso"]
        }
    }
}

const calcularMassaMagra = {
    function: () => {},
    declaration: {
        name: "calcularMassaMagra",
        description: "Retorna o calculo de massa magra do usuario",
        parameters: {
            type: "OBJECT",
            properties: {
                massaGorda:{
                    type: "STRING",
                    description: "Quantidade de massa gorda do usuario"
                },
                peso: {
                    type: "FLOAT",
                    description: "O peso do usuario, no formato XX.XX Quilos"
                }
            }
        }
    }
}

const montarIdeiasDePrato = {
    function: () =>{},
    declaration: {
        name: "montarIdeiasDePrato",
        description: "Retorna uma ideia de pratos para o usuario baseando-se nos alimentos fornecidos pelo usuario e tambem na Tabela Brasileira de Composição de Alimentos",
    parameters:{
        type: "OBJECT",
        properties:{
            alimentos: {
                type: "STRING",
                description: "Alimentos fornecidos pelo usuario com sua devida quantidade seja ela em Quilos/gramas ou valor unitario"
            }
        },
        required: ["alimentos"],
     }
    }
}

const allDefinitions = [calcularGorduraCorporal, calcularIMC, calcularMassaGorda, calcularMassaMagra, montarIdeiasDePrato]

export {allDefinitions}