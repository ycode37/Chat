import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import App from "../App";

function ChatPage() {
	return <main aria-label="Chat application">RealTime Chat</main>;
}

function LoginPage() {
	return <main aria-label="Login">Login</main>;
}

function RegisterPage() {
	return <main aria-label="Register">Register</main>;
}

export default function Router() {
	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<App />} />
				<Route path="/chat" element={<ChatPage />} />
				<Route path="/login" element={<LoginPage />} />
				<Route path="/register" element={<RegisterPage />} />
				<Route path="*" element={<Navigate to="/chat" replace />} />
			</Routes>
		</BrowserRouter>
	);
}
