import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import App from "../App";
import ChatScreen from "../features/chat/pages/ChatPage";
import LoginPage from "../features/auth/pages/LoginPage";
import RegisterPage from "../features/auth/pages/RegisterPage";
import OTPage from "../features/auth/pages/OTPage";
import SessionGuard from "../features/auth/components/SessionGuard";




export default function Router() {
	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<App />} />
				<Route
					path="/chat"
					element={
						<SessionGuard mode="authenticated">
							<ChatScreen />
						</SessionGuard>
					}
				/>
				<Route
					path="/login"
					element={
						<SessionGuard mode="guest">
							<LoginPage />
						</SessionGuard>
					}
				/>
				<Route
					path="/register"
					element={
						<SessionGuard mode="guest">
							<RegisterPage />
						</SessionGuard>
					}
				/>
				<Route
					path="/otp"
					element={
						<SessionGuard mode="guest">
							<OTPage />
						</SessionGuard>
					}
				/>
				<Route path="*" element={<Navigate to="/chat" replace />} />
			</Routes>
		</BrowserRouter>
	);
}
