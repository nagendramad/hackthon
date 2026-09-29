package com.sentinel.memory.ui.dashboard

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.sentinel.memory.model.Incident

@Composable
fun DashboardScreen(
    viewModel: DashboardViewModel = viewModel(factory = DashboardViewModelFactory()),
    onIncidentClick: (String) -> Unit,
    onMemoryClick: () -> Unit,
    onChatClick: () -> Unit
) {
    val incidents by viewModel.incidents.collectAsState()
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "Dashboard")
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Card(modifier = Modifier.weight(1f)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(text = "Critical")
                    Text(text = incidents.count { it.severity.equals("CRITICAL", true) }.toString())
                }
            }
            Card(modifier = Modifier.weight(1f)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(text = "High")
                    Text(text = incidents.count { it.severity.equals("HIGH", true) }.toString())
                }
            }
        }
        Button(onClick = onMemoryClick, modifier = Modifier.fillMaxWidth()) {
            Text("Memory Explorer")
        }
        Button(onClick = onChatClick, modifier = Modifier.fillMaxWidth()) {
            Text("Agent Chat")
        }
        LazyColumn(modifier = Modifier.fillMaxSize()) {
            items(incidents) { incident ->
                Card(modifier = Modifier.padding(vertical = 4.dp)) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(text = incident.title)
                        Text(text = incident.severity)
                    }
                }
            }
        }
    }
}
