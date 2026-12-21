import { Component } from "react";
import { relatarErro } from "@/lib/monitoramento";

/** Se uma tela quebra, mostra o `fallback` no lugar da tela em branco e manda o erro para o monitoramento. */
export class ProtecaoDeErro extends Component {
  state = { erro: null };

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro, info) {
    relatarErro(erro, { componentStack: info?.componentStack });
  }

  render() {
    return this.state.erro ? this.props.fallback : this.props.children;
  }
}
