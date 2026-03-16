import express from 'express'
import { Pool } from 'pg'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import apiRoutes from './routes/api.js'
import { authMiddleware, optionalAuth } from './middleware/auth.js'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = process.env.PORT || 3000

// 数据库连接池
const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
})

// 中间件
app.use(cors())
app.use(express.json({ limit: '50mb' }))

// API 路由
app.use('/api/auth', authRoutes)
app.use('/api', apiRoutes)
app.use(express.static(path.join(__dirname, '../dist')))

// 测试数据库连接
app.get('/api/health', async (req, res) => {
  try {
    const client = await pool.connect()
    await client.query('SELECT NOW()')
    client.release()
    res.json({ status: 'ok', database: 'connected' })
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message })
  }
})

// ============ 用户相关 ============

// 获取用户列表
app.get('/api/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, username, real_name, role, created_at FROM drone.users ORDER BY created_at')
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============ 病害相关 ============

app.get('/api/defects', async (req, res) => {
  try {
    const { status, severity, type } = req.query
    let query = 'SELECT * FROM drone.defects WHERE 1=1'
    const params = []
    
    if (status) {
      params.push(status)
      query += ` AND status = $${params.length}`
    }
    if (severity) {
      params.push(severity)
      query += ` AND severity = $${params.length}`
    }
    if (type) {
      params.push(type)
      query += ` AND type = $${params.length}`
    }
    
    query += ' ORDER BY created_at DESC'
    
    const result = await pool.query(query, params)
    const defects = result.rows.map(row => ({
      id: row.id,
      type: row.type,
      severity: row.severity,
      location: {
        lat: row.location_lat,
        lng: row.location_lng,
        roadName: row.road_name,
        mileage: row.mileage
      },
      description: row.description,
      images: row.images || [],
      status: row.status,
      assignedTo: row.assigned_to,
      createdAt: row.created_at,
      completedAt: row.completed_at
    }))
    
    res.json(defects)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/defects/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM drone.defects WHERE id = $1', [req.params.id])
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Defect not found' })
    }
    const row = result.rows[0]
    res.json({
      id: row.id,
      type: row.type,
      severity: row.severity,
      location: {
        lat: row.location_lat,
        lng: row.location_lng,
        roadName: row.road_name,
        mileage: row.mileage
      },
      description: row.description,
      images: row.images || [],
      status: row.status,
      assignedTo: row.assigned_to,
      createdAt: row.created_at,
      completedAt: row.completed_at
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/defects', async (req, res) => {
  try {
    const { type, severity, location, description, images } = req.body
    const result = await pool.query(
      `INSERT INTO drone.defects (type, severity, location_lat, location_lng, road_name, mileage, description, images, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
       RETURNING *`,
      [type, severity, location.lat, location.lng, location.roadName, location.mileage, description, images || []]
    )
    const row = result.rows[0]
    res.status(201).json({
      id: row.id,
      type: row.type,
      severity: row.severity,
      location: {
        lat: row.location_lat,
        lng: row.location_lng,
        roadName: row.road_name,
        mileage: row.mileage
      },
      description: row.description,
      images: row.images || [],
      status: row.status,
      createdAt: row.created_at
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/defects/:id', async (req, res) => {
  try {
    const { status, assignedTo } = req.body
    const updates = []
    const params = []
    
    if (status) {
      params.push(status)
      updates.push(`status = $${params.length}`)
      if (status === 'completed') {
        updates.push('completed_at = CURRENT_TIMESTAMP')
      }
    }
    if (assignedTo) {
      params.push(assignedTo)
      updates.push(`assigned_to = $${params.length}`)
    }
    
    params.push(req.params.id)
    
    const result = await pool.query(
      `UPDATE drone.defects SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Defect not found' })
    }
    
    res.json({ message: 'Updated', defect: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============ 工单相关 ============

app.get('/api/workorders', async (req, res) => {
  try {
    const { status, assignee } = req.query
    let query = `
      SELECT w.*, u.real_name as assignee_name, d.real_name as dispatcher_name,
             COALESCE(ARRAY_AGG(DISTINCT dft.id) FILTER (WHERE dft.id IS NOT NULL), ARRAY[]::uuid[]) as defect_ids
      FROM drone.work_orders w
      LEFT JOIN drone.users u ON w.assignee = u.id
      LEFT JOIN drone.users d ON w.dispatcher = d.id
      LEFT JOIN drone.work_order_defects wod ON w.id = wod.work_order_id
      LEFT JOIN drone.defects dft ON wod.defect_id = dft.id
      WHERE 1=1
    `
    const queryParams = []
    
    if (status) {
      queryParams.push(status)
      query += ` AND w.status = $${queryParams.length}`
    }
    
    query += ' GROUP BY w.id, u.real_name, d.real_name ORDER BY w.created_at DESC'
    
    const result = await pool.query(query, queryParams)
    
    const workOrders = result.rows.map(row => ({
      id: row.id,
      defectIds: row.defect_ids || [],
      assignee: row.assignee_name,
      assigneeId: row.assignee,
      dispatcher: row.dispatcher_name,
      status: row.status,
      priority: row.priority,
      createdAt: row.created_at,
      dispatchedAt: row.dispatched_at,
      acceptedAt: row.accepted_at,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      completedAt: row.completed_at,
      dueDate: row.due_date,
      notes: row.notes,
      rejectReason: row.reject_reason
    }))
    
    res.json(workOrders)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/workorders/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT w.*, u.real_name as assignee_name, d.real_name as dispatcher_name
      FROM drone.work_orders w
      LEFT JOIN drone.users u ON w.assignee = u.id
      LEFT JOIN drone.users d ON w.dispatcher = d.id
      WHERE w.id = $1
    `, [req.params.id])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Work order not found' })
    }
    
    const row = result.rows[0]
    
    // 获取关联病害
    const defectsResult = await pool.query(`
      SELECT d.* FROM drone.defects d
      JOIN drone.work_order_defects wod ON d.id = wod.defect_id
      WHERE wod.work_order_id = $1
    `, [req.params.id])
    
    // 获取施工记录
    const recordResult = await pool.query(`
      SELECT * FROM drone.construction_records WHERE work_order_id = $1
    `, [req.params.id])
    
    res.json({
      id: row.id,
      defectIds: defectsResult.rows.map(d => d.id),
      defects: defectsResult.rows,
      assignee: row.assignee_name,
      assigneeId: row.assignee,
      dispatcher: row.dispatcher_name,
      status: row.status,
      priority: row.priority,
      createdAt: row.created_at,
      dispatchedAt: row.dispatched_at,
      acceptedAt: row.accepted_at,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      completedAt: row.completed_at,
      dueDate: row.due_date,
      notes: row.notes,
      rejectReason: row.reject_reason,
      constructionRecord: recordResult.rows[0] || null
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 创建工单（派单）
app.post('/api/workorders', async (req, res) => {
  try {
    const { defectIds, assignee, dispatcher, priority, dueDate, notes } = req.body
    
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      
      // 获取用户 ID
      let assigneeId = assignee
      if (typeof assignee === 'string') {
        const userResult = await client.query('SELECT id FROM drone.users WHERE real_name = $1', [assignee])
        if (userResult.rows.length === 0) {
          throw new Error('Assignee not found')
        }
        assigneeId = userResult.rows[0].id
      }
      
      let dispatcherId = dispatcher
      if (typeof dispatcher === 'string') {
        const dispResult = await client.query('SELECT id FROM drone.users WHERE real_name = $1', [dispatcher])
        if (dispResult.rows.length > 0) {
          dispatcherId = dispResult.rows[0].id
        }
      }
      
      // 创建工单
      const woResult = await client.query(
        `INSERT INTO drone.work_orders (assignee, dispatcher, status, priority, due_date, notes, dispatched_at)
         VALUES ($1, $2, 'dispatched', $3, $4, $5, CURRENT_TIMESTAMP) RETURNING *`,
        [assigneeId, dispatcherId, priority, dueDate, notes || '']
      )
      const workOrder = woResult.rows[0]
      
      // 关联病害
      for (const defectId of defectIds) {
        await client.query(
          'INSERT INTO drone.work_order_defects (work_order_id, defect_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [workOrder.id, defectId]
        )
        // 更新病害状态
        await client.query(
          "UPDATE drone.defects SET status = 'assigned', assigned_to = $1 WHERE id = $2",
          [assigneeId, defectId]
        )
      }
      
      await client.query('COMMIT')
      
      res.status(201).json({
        id: workOrder.id,
        defectIds,
        assignee,
        dispatcher,
        status: 'dispatched',
        priority: workOrder.priority,
        createdAt: workOrder.created_at,
        dispatchedAt: workOrder.dispatched_at,
        dueDate: workOrder.due_date,
        notes: workOrder.notes
      })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 接收任务
app.post('/api/workorders/:id/accept', async (req, res) => {
  try {
    const { workerId } = req.body || {}
    
    const result = await pool.query(
      `UPDATE drone.work_orders 
       SET status = 'accepted', accepted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'dispatched'
       RETURNING *`,
      [req.params.id]
    )
    
    if (result.rows.length === 0) {
      return res.status(400).json({ error: '无法接收任务，可能已被接收或状态不正确' })
    }
    
    res.json({ message: '任务已接收', workOrder: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 开始施工
app.post('/api/workorders/:id/start', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE drone.work_orders 
       SET status = 'in_progress', started_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'accepted'
       RETURNING *`,
      [req.params.id]
    )
    
    if (result.rows.length === 0) {
      return res.status(400).json({ error: '无法开始施工，任务状态不正确' })
    }
    
    res.json({ message: '施工已开始', workOrder: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 提交施工记录（含工程量和照片）
app.post('/api/workorders/:id/submit', async (req, res) => {
  try {
    const { workerId, actualQuantity, materialsUsed, beforeImages, afterImages, description, latitude, longitude } = req.body || {}
    
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      
      // 创建施工记录
      const recordResult = await client.query(
        `INSERT INTO drone.construction_records 
         (work_order_id, worker_id, actual_quantity, materials_used, before_images, after_images, description, latitude, longitude, submitted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
         RETURNING *`,
        [req.params.id, workerId, JSON.stringify(actualQuantity), materialsUsed || [], beforeImages || [], afterImages || [], description, latitude, longitude]
      )
      
      // 更新工单状态
      await client.query(
        `UPDATE drone.work_orders 
         SET status = 'submitted', submitted_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [req.params.id]
      )
      
      await client.query('COMMIT')
      
      res.json({ 
        message: '施工记录已提交，等待验收', 
        record: recordResult.rows[0]
      })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 验收工单
app.post('/api/workorders/:id/approve', async (req, res) => {
  try {
    const { approvedBy, approved, notes } = req.body
    const isApproved = approved === true
    
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      
      // 更新施工记录验收状态
      const approvalStatus = isApproved ? 'approved' : 'rejected'
      const approvalNotes = notes || null
      // approvedBy 可能是空字符串或无效 UUID，处理为 NULL
      const validApprovedBy = approvedBy && typeof approvedBy === 'string' && approvedBy.length > 10 ? approvedBy : null
      
      const recordResult = await client.query(
        `UPDATE drone.construction_records 
         SET approval_status = $1::varchar, approved_by = $2::uuid, approved_at = CURRENT_TIMESTAMP, approval_notes = $3::text
         WHERE work_order_id = $4::uuid
         RETURNING *`,
        [approvalStatus, validApprovedBy, approvalNotes, req.params.id]
      )
      
      // 更新工单状态
      const newStatus = isApproved ? 'completed' : 'rejected'
      const rejectReason = isApproved ? null : (notes || null)
      const woResult = await client.query(
        `UPDATE drone.work_orders 
         SET status = $1::varchar, completed_at = CASE WHEN $1 = 'completed'::varchar THEN CURRENT_TIMESTAMP ELSE completed_at END, reject_reason = $2::text
         WHERE id = $3::uuid
         RETURNING *`,
        [newStatus, rejectReason, req.params.id]
      )
      
      // 如果验收通过，更新关联病害状态
      if (isApproved) {
        await client.query(
          `UPDATE drone.defects 
           SET status = 'completed'::varchar, completed_at = CURRENT_TIMESTAMP
           WHERE id IN (SELECT defect_id FROM drone.work_order_defects WHERE work_order_id = $1::uuid)`,
          [req.params.id]
        )
      }
      
      await client.query('COMMIT')
      
      res.json({ 
        message: isApproved ? '工单已验收通过' : '工单已驳回', 
        record: recordResult.rows[0],
        workOrder: woResult.rows[0]
      })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 更新工单状态（通用）
app.put('/api/workorders/:id', async (req, res) => {
  try {
    const { status } = req.body
    const result = await pool.query(
      `UPDATE drone.work_orders 
       SET status = $1, completed_at = CASE WHEN $1 = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END
       WHERE id = $2 RETURNING *`,
      [status, req.params.id]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Work order not found' })
    }
    
    res.json({ message: 'Updated', workOrder: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============ 施工记录相关 ============

app.get('/api/construction-records', async (req, res) => {
  try {
    const { workOrderId, approvalStatus } = req.query
    let query = `
      SELECT cr.*, w.status as work_order_status, u.real_name as worker_name
      FROM drone.construction_records cr
      JOIN drone.work_orders w ON cr.work_order_id = w.id
      LEFT JOIN drone.users u ON cr.worker_id = u.id
      WHERE 1=1
    `
    const params = []
    
    if (workOrderId) {
      params.push(workOrderId)
      query += ` AND cr.work_order_id = $${params.length}`
    }
    
    if (approvalStatus) {
      params.push(approvalStatus)
      query += ` AND cr.approval_status = $${params.length}`
    }
    
    query += ' ORDER BY cr.submitted_at DESC'
    
    const result = await pool.query(query, params)
    
    const records = result.rows.map(row => ({
      id: row.id,
      workOrderId: row.work_order_id,
      workOrderStatus: row.work_order_status,
      worker: row.worker_name,
      actualQuantity: row.actual_quantity,
      materialsUsed: row.materials_used,
      beforeImages: row.before_images,
      afterImages: row.after_images,
      description: row.description,
      latitude: row.latitude,
      longitude: row.longitude,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      approvalStatus: row.approval_status,
      approvedBy: row.approved_by,
      approvedAt: row.approved_at,
      approvalNotes: row.approval_notes
    }))
    
    res.json(records)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/construction-records/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM drone.construction_records WHERE id = $1', [req.params.id])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' })
    }
    
    const row = result.rows[0]
    res.json({
      id: row.id,
      workOrderId: row.work_order_id,
      actualQuantity: row.actual_quantity,
      materialsUsed: row.materials_used,
      beforeImages: row.before_images,
      afterImages: row.after_images,
      description: row.description,
      latitude: row.latitude,
      longitude: row.longitude,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      approvalStatus: row.approval_status,
      approvedBy: row.approved_by,
      approvedAt: row.approved_at,
      approvalNotes: row.approval_notes
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============ 轨迹相关 ============

app.get('/api/trajectories', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, d.drone_id
      FROM drone.trajectories t
      LEFT JOIN drone.drones d ON t.drone_id = d.id
      ORDER BY t.flight_date DESC
    `)
    
    const trajectories = result.rows.map(row => ({
      id: row.id,
      droneId: row.drone_id,
      date: row.flight_date,
      points: row.points,
      distance: row.distance,
      duration: row.duration
    }))
    
    res.json(trajectories)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============ 统计相关 ============

app.get('/api/statistics', async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM drone.defects) as total_defects,
        (SELECT COUNT(*) FROM drone.defects WHERE status = 'completed') as completed_defects,
        (SELECT COUNT(*) FROM drone.work_orders WHERE status = 'completed') as completed_orders,
        (SELECT COUNT(*) FROM drone.work_orders WHERE status = 'dispatched') as dispatched_orders,
        (SELECT COUNT(*) FROM drone.work_orders WHERE status = 'submitted') as submitted_orders
    `)
    
    const row = stats.rows[0]
    const totalDefects = parseInt(row.total_defects)
    const completedDefects = parseInt(row.completed_defects)
    const repairRate = totalDefects > 0 ? Math.round((completedDefects / totalDefects) * 100) : 0
    
    res.json({
      totalDefects,
      completedDefects,
      defectsByType: {},
      defectsBySeverity: {},
      workOrdersCompleted: parseInt(row.completed_orders),
      dispatchedOrders: parseInt(row.dispatched_orders),
      submittedOrders: parseInt(row.submitted_orders),
      repairRate,
      avgRepairTime: 48
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// SPA 回退 - 使用中间件方式
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    res.sendFile(path.join(__dirname, '../dist/index.html'))
  } else {
    next()
  }
})

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 服务器运行在 http://0.0.0.0:${PORT}`)
  console.log(`📡 数据库：${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`)
})
