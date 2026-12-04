import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import App from "../App";
import ChatScreen from "../features/chat/pages/ChatPage";
import LoginPage from "../features/auth/pages/LoginPage";
import RegisterPage from "../features/auth/pages/RegisterPage";
import OTPage from "../features/auth/pages/OTPage";




export default function Router() {
	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<App />} />
				<Route path="/chat" element={<ChatScreen />} />
				<Route path="/login" element={<LoginPage />} />
				<Route path="/register" element={<RegisterPage />} />
				<Route path="/otp" element={<OTPage />} />
				<Route path="*" element={<Navigate to="/chat" replace />} />
			</Routes>
		</BrowserRouter>
	);
}
