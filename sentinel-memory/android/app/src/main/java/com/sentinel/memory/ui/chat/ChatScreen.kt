package com.sentinel.memory.ui.chat

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.sentinel.memory.model.ChatResponse

@Composable
fun ChatScreen(onBack: () -> Unit) {
    val viewModel: ChatViewModel = viewModel(factory = ChatViewModelFactory())
    val messages by viewModel.messages.collectAsState()
    var message by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(text = "Agent Chat")
        LazyColumn(modifier = Modifier.weight(1f)) {
            items(messages) { msg ->
                Text(text = msg.response)
            }
        }
        OutlinedTextField(
            value = message,
            onValueChange = { message = it },
            label = { androidx.compose.material3.Text("Ask Sentinel...") },
            modifier = Modifier.fillMaxWidth()
        )
        Button(onClick = {
            viewModel.sendMessage(message)
            message = ""
        }, modifier = Modifier.fillMaxWidth()) {
            Text("Send")
        }
        Button(onClick = onBack, modifier = Modifier.fillMaxWidth()) {
            Text("Back")
        }
    }
}
