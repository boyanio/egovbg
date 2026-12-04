import { mount } from "svelte";
import App from "./App.svelte";
import { localizeValidation } from "./lib/validation";
import "./style.css";

localizeValidation();
mount(App, { target: document.querySelector("#app")! });
