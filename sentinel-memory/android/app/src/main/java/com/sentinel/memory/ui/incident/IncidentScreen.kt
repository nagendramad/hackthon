package com.sentinel.memory.ui.incident

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel

@Composable
fun IncidentScreen(
    incidentId: String,
    onBack: () -> Unit,
    onViewMemory: () -> Unit,
    onOpenChat: () -> Unit
) {
    val viewModel: IncidentViewModel = viewModel(factory = IncidentViewModelFactory())
    val analysis by viewModel.analysis.collectAsState()

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(text = "Incident: $incidentId")
        Button(onClick = { viewModel.analyze(incidentId) }, modifier = Modifier.fillMaxWidth()) {
            Text("Analyze")
        }
        analysis?.let {
            Text(text = "Risk: ${it.risk}")
            Text(text = "Reasoning: ${it.reasoning}")
        }
        Button(onClick = onViewMemory, modifier = Modifier.fillMaxWidth()) {
            Text("View Memory")
        }
        Button(onClick = onOpenChat, modifier = Modifier.fillMaxWidth()) {
            Text("Chat with Agent")
        }
        Button(onClick = onBack, modifier = Modifier.fillMaxWidth()) {
            Text("Back")
        }
    }
}
