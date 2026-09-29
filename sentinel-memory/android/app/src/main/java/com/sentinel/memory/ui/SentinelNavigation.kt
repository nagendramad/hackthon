package com.sentinel.memory.ui

import androidx.compose.runtime.Composable
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.sentinel.memory.ui.login.LoginScreen
import com.sentinel.memory.ui.dashboard.DashboardScreen
import com.sentinel.memory.ui.incident.IncidentScreen
import com.sentinel.memory.ui.memory.MemoryScreen
import com.sentinel.memory.ui.chat.ChatScreen

sealed class Screen(val route: String) {
    data object Login : Screen("login")
    data object Dashboard : Screen("dashboard")
    data object Incident : Screen("incident/{incidentId}") {
        fun createRoute(incidentId: String) = "incident/$incidentId"
    }

    data object Memory : Screen("memory")
    data object Chat : Screen("chat")
}

@Composable
fun AppNavigation() {
    val navController = rememberNavController()
    NavHost(navController = navController, startDestination = Screen.Login.route) {
        composable(Screen.Login.route) { LoginScreen(onLoginSuccess = { navController.navigate(Screen.Dashboard.route) }) }
        composable(Screen.Dashboard.route) {
            DashboardScreen(
                onIncidentClick = { incidentId -> navController.navigate(Screen.Incident.createRoute(incidentId)) },
                onMemoryClick = { navController.navigate(Screen.Memory.route) },
                onChatClick = { navController.navigate(Screen.Chat.route) }
            )
        }
        composable(Screen.Incident.route) { backStackEntry ->
            val incidentId = backStackEntry.arguments?.getString("incidentId") ?: ""
            IncidentScreen(
                incidentId = incidentId,
                onBack = { navController.popBackStack() },
                onViewMemory = { navController.navigate(Screen.Memory.route) },
                onOpenChat = { navController.navigate(Screen.Chat.route) }
            )
        }
        composable(Screen.Memory.route) {
            MemoryScreen(onBack = { navController.popBackStack() })
        }
        composable(Screen.Chat.route) {
            ChatScreen(onBack = { navController.popBackStack() })
        }
    }
}
