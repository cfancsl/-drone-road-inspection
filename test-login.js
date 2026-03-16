import axios from 'axios'

const API = 'http://localhost:3000/api'

async function testLogin() {
  try {
    console.log('测试登录 API...')
    const res = await axios.post(`${API}/auth/login`, {
      username: 'admin',
      password: '123456'
    })
    console.log('✅ 登录成功!')
    console.log('Token:', res.data.token)
    console.log('用户:', res.data.user)
  } catch (err) {
    console.error('❌ 登录失败')
    if (err.response) {
      console.error('状态码:', err.response.status)
      console.error('响应:', err.response.data)
    } else {
      console.error('错误:', err.message)
    }
  }
}

testLogin()
