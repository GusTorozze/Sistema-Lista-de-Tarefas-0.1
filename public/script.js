const API = "https://sistema-lista-de-tarefas-0-1.onrender.com";

function formatarData(dataISO){
    const d = new Date(dataISO);
    const dia = String(d.getDate()).padStart(2,"0");
    const mes = String(d.getMonth()+1).padStart(2,"0");
    const ano = d.getFullYear();
    return `${dia}/${mes}/${ano}`;
}

async function carregar(){
    const res = await fetch(`${API}/tarefas`);

    const dados = await res.json();
    let total = 0;

    const tabela = document.getElementById("lista");
    tabela.innerHTML="";

    dados.forEach(t => {

        total += Number(t.custo);

        let classe = "";
        if(Number(t.custo) >= 1000){
            classe = "alto";
        }

        tabela.innerHTML += `
        <tr class="${classe}">
            <td>${t.id_tarefa}</td>
            <td>${t.nome}</td>
            <td>R$ ${t.custo}</td>
            <td>${formatarData(t.data_limite)}</td>
            <td>
                <button onclick="subir(${t.id_tarefa})">⬆</button>
                <button onclick="descer(${t.id_tarefa})">⬇</button>
                <button onclick="editar(${t.id_tarefa}, '${t.nome}', ${t.custo}, '${t.data_limite}')">Editar</button>
                <button onclick="excluir(${t.id_tarefa})">Excluir</button>
            </td>
        </tr>`;
    });

    document.getElementById("total").innerText = total.toFixed(2);
}

async function adicionar(){
    const nome = document.getElementById("nome").value.trim();
    const custo = document.getElementById("custo").value;
    const data = document.getElementById("data").value;

    if(!nome || !custo || !data){
        alert("Preencha todos os campos");
        return;
    }

    if(/\d/.test(nome)){
        alert("Nome não pode conter números");
        return;
    }

    const hoje = new Date().toISOString().split("T")[0];
    if(data < hoje){
        alert("Não é permitido data no passado");
        return;
    }

    const resposta = await fetch(`${API}/add`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({nome,custo,data_limite:data})
    });

    const dados = await resposta.json();

    if(dados.erro){
        alert(dados.erro);
        return;
    }

    document.getElementById("nome").value="";
    document.getElementById("custo").value="";
    document.getElementById("data").value="";

    carregar();
}

async function excluir(id){
    const confirmar = confirm("Tem certeza que deseja excluir a tarefa?");
    if(!confirmar) return;

    await fetch(`${API}/delete/${id}`,{
        method:"DELETE"
    });

    carregar();
}


function editar(id,nome,custo,data){
    document.getElementById("modalEditar").style.display="flex";

    document.getElementById("editId").value=id;
    document.getElementById("editNome").value=nome;
    document.getElementById("editCusto").value=custo;
    document.getElementById("editData").value=data.split("T")[0];
}


function fecharModal(){
    document.getElementById("modalEditar").style.display="none";
}


async function salvarEdicao(){

    const id = document.getElementById("editId").value;
    const nome = document.getElementById("editNome").value.trim();
    const custo = document.getElementById("editCusto").value;
    const data = document.getElementById("editData").value;

    if(!nome || !custo || !data){
        alert("Preencha todos os campos");
        return;
    }

    if(/\d/.test(nome)){
        alert("Nome não pode conter números");
        return;
    }

    await fetch(`${API}/update/${id}`,{
        method:"PUT",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
            nome,
            custo,
            data_limite:data
        })
    });

    fecharModal();
    carregar();
}

async function subir(id){
    await fetch(`${API}/subir/${id}`,{method:"PUT"});
    carregar();
}

async function descer(id){
    await fetch(`${API}/descer/${id}`,{method:"PUT"});
    carregar();
}

carregar();
