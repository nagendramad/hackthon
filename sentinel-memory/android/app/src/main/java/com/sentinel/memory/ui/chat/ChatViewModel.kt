package com.sentinel.memory.ui.chat

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentinel.memory.model.ChatRequest
import com.sentinel.memory.model.ChatResponse
import com.sentinel.memory.repository.SentinelRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class ChatViewModel(private val repository: SentinelRepository) : ViewModel() {
    private val _messages = MutableStateFlow<List<ChatResponse>>(emptyList())
    val messages: StateFlow<List<ChatResponse>> = _messages

    fun sendMessage(message: String, incidentId: String? = null) {
        viewModelScope.launch {
            try {
                val response = repository.chat(message, incidentId)
                _messages.value = _messages.value + response
            } catch (e: Exception) {
                _messages.value = _messages.value + ChatResponse(response = "Error: ${e.message}")
            }
        }
    }
}
