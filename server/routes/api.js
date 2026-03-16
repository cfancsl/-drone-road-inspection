import { Router } from 'express'
import { Pool } from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const router = Router()

// 数据库连接池
const pool = new Pool({
  host: process.env.DB_HOST || 'pgm-2vcacq7a473sj626.pgsql.cn-chengdu.rds.aliyuncs.com',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Sxkj@9313',
  database: process.env.DB_NAME || 'drone_road_inspection',
  ssl: false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
})

// 测试数据库连接
router.get('/health', async (req, res) => {
  try {
    const client = await pool.connect()
    await client.query('SELECT NOW()')
    client.release()
    res.json({ status: 'ok', database: 'connected' })
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message })
  }
})

// ==================== 用户管理 ====================

// 获取用户列表
router.get('/users', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.username, u.real_name, u.role, u.created_at,
             STRING_AGG(r.role_name, ', ') as roles,
             STRING_AGG(o.org_name, ', ') as organizations
      FROM drone.users u
      LEFT JOIN drone.user_roles ur ON u.id = ur.user_id
      LEFT JOIN drone.roles r ON ur.role_id = r.id
      LEFT JOIN drone.user_organization uo ON u.id = uo.user_id
      LEFT JOIN drone.organizations o ON uo.org_id = o.id
      GROUP BY u.id, u.username, u.real_name, u.role, u.created_at
      ORDER BY u.created_at
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 获取角色列表
router.get('/roles', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM drone.roles WHERE status = \'active\' ORDER BY sort_order')
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 获取组织架构
router.get('/organizations', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, p.org_name as parent_name
      FROM drone.organizations o
      LEFT JOIN drone.organizations p ON o.parent_id = p.id
      WHERE o.status = 'active'
      ORDER BY o.level, o.sort_order
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ==================== 巡检历史 ====================

// 获取巡检记录列表
router.get('/inspections', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.*, d.drone_id
      FROM drone.inspections i
      LEFT JOIN drone.drones d ON i.drone_id = d.id
      ORDER BY i.inspection_time DESC
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 创建巡检记录
router.post('/inspections', async (req, res) => {
  try {
    const { droneId, routeName, inspectionTime, distance, duration, defectCount, hasVideo, trajectory, notes } = req.body
    const roadCode = routeName.split(' ')[0]
    const mileageMatch = routeName.match(/K(\d+(?:\.\d+)?)(?:-K(\d+(?:\.\d+))?)/)
    const startMileage = mileageMatch ? parseFloat(mileageMatch[1]) : 0
    const endMileage = mileageMatch && mileageMatch[2] ? parseFloat(mileageMatch[2]) : startMileage + 50
    
    const result = await pool.query(`
      INSERT INTO drone.inspections 
      (drone_id, inspection_time, road_code, road_name, start_mileage, end_mileage, distance, duration, defect_count, has_video, status, trajectory, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `, [droneId, inspectionTime, roadCode, routeName, startMileage, endMileage, distance, duration, defectCount, hasVideo, 'completed', trajectory, notes])
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ==================== AI 智能分析 ====================

// 获取 AI 识别问题列表
router.get('/ai-problems', async (req, res) => {
  try {
    const { status } = req.query
    let query = `SELECT * FROM drone.ai_problems WHERE 1=1`
    const params = []
    
    if (status) {
      params.push(status)
      query += ` AND status = $${params.length}`
    }
    
    query += ' ORDER BY detect_time DESC'
    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 更新 AI 问题状态（复核）
router.put('/ai-problems/:id/review', async (req, res) => {
  try {
    const { id } = req.params
    const { status, reviewComment, defectId } = req.body
    
    const result = await pool.query(`
      UPDATE drone.ai_problems 
      SET status = $1, review_comment = $2, defect_id = $3
      WHERE id = $4
      RETURNING *
    `, [status, reviewComment, defectId || null, id])
    
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 创建 AI 问题
router.post('/ai-problems', async (req, res) => {
  try {
    const { inspectionId, type, roadCode, roadName, mileage, locationLat, locationLng, confidence, description, area, length, width, suggestedSeverity, images } = req.body
    
    const result = await pool.query(`
      INSERT INTO drone.ai_problems 
      (inspection_id, type, road_code, road_name, mileage, location_lat, location_lng, confidence, status, description, area, length, width, suggested_severity, images)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9, $10, $11, $12, $13, $14)
      RETURNING *
    `, [inspectionId, type, roadCode, roadName, mileage, locationLat, locationLng, confidence, description, area, length, width, suggestedSeverity, images])
    
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ==================== 病害台账 ====================

// 获取病害列表
router.get('/defects', async (req, res) => {
  try {
    const { status, roadCode, severity } = req.query
    let query = `SELECT * FROM drone.defects WHERE 1=1`
    const params = []
    
    if (status) {
      params.push(status)
      query += ` AND status = $${params.length}`
    }
    if (roadCode) {
      params.push(roadCode)
      query += ` AND road_code = $${params.length}`
    }
    if (severity) {
      params.push(severity)
      query += ` AND severity = $${params.length}`
    }
    
    query += ' ORDER BY created_at DESC'
    const result = await pool.query(query, params)
    
    const defects = result.rows.map(row => ({
      id: row.id,
      type: row.type,
      severity: row.severity,
      roadCode: row.road_code,
      roadName: row.road_name,
      mileage: row.mileage,
      location: { lat: row.location_lat, lng: row.location_lng },
      description: row.description,
      images: row.images || [],
      area: row.area,
      length: row.length,
      width: row.width,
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

// 创建病害
router.post('/defects', async (req, res) => {
  try {
    const { type, severity, roadCode, roadName, mileage, location, description, images, area, length, width } = req.body
    
    const result = await pool.query(`
      INSERT INTO drone.defects 
      (type, severity, road_code, road_name, mileage, location_lat, location_lng, description, images, area, length, width, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending')
      RETURNING *
    `, [type, severity, roadCode, roadName, mileage, location.lat, location.lng, description, images, area, length, width])
    
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 更新病害状态
router.put('/defects/:id', async (req, res) => {
  try {
    const { id } = req.params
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
    
    params.push(id)
    
    const result = await pool.query(`
      UPDATE drone.defects 
      SET ${updates.join(', ')} 
      WHERE id = $${params.length} 
      RETURNING *
    `, params)
    
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ==================== 派单管理 ====================

// 获取工单列表
router.get('/workorders', async (req, res) => {
  try {
    const { status } = req.query
    let query = `
      SELECT w.*, u.real_name as assignee_name, d.real_name as dispatcher_name
      FROM drone.work_orders w
      LEFT JOIN drone.users u ON w.assignee = u.id
      LEFT JOIN drone.users d ON w.dispatcher = d.id
      WHERE 1=1
    `
    const params = []
    
    if (status) {
      params.push(status)
      query += ` AND w.status = $${params.length}`
    }
    
    query += ' ORDER BY w.created_at DESC'
    const result = await pool.query(query, params)
    
    const workOrders = result.rows.map(row => ({
      id: row.id,
      assignee: row.assignee_name,
      assigneeId: row.assignee,
      dispatcher: row.dispatcher_name,
      roadCode: row.road_code,
      roadName: row.road_name,
      startMileage: row.start_mileage,
      endMileage: row.end_mileage,
      totalArea: row.total_area,
      status: row.status,
      priority: row.priority,
      createdAt: row.created_at,
      dueDate: row.due_date,
      completedAt: row.completed_at,
      notes: row.notes
    }))
    
    // 获取每个工单关联的病害
    for (const wo of workOrders) {
      const defectsResult = await pool.query(
        `SELECT d.* FROM drone.defects d
         JOIN drone.work_order_defects wod ON d.id = wod.defect_id
         WHERE wod.work_order_id = $1`,
        [wo.id]
      )
      wo.defectIds = defectsResult.rows.map(d => d.id)
    }
    
    res.json(workOrders)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 创建工单
router.post('/workorders', async (req, res) => {
  try {
    const { defectIds, assignee, priority, dueDate, notes } = req.body
    
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      
      // 获取病害信息
      const defectsResult = await client.query(
        'SELECT * FROM drone.defects WHERE id = ANY($1)',
        [defectIds]
      )
      
      if (defectsResult.rows.length === 0) {
        throw new Error('未找到病害')
      }
      
      // 计算路线范围
      const roadCode = defectsResult.rows[0].road_code
      const roadName = defectsResult.rows[0].road_name
      const mileages = defectsResult.rows.map(d => d.mileage)
      const startMileage = Math.min(...mileages)
      const endMileage = Math.max(...mileages)
      const totalArea = defectsResult.rows.reduce((sum, d) => sum + (d.area || 0), 0)
      
      // 获取处理人 ID
      let assigneeId = assignee
      if (typeof assignee === 'string') {
        const userResult = await client.query('SELECT id FROM drone.users WHERE real_name = $1', [assignee])
        if (userResult.rows.length > 0) {
          assigneeId = userResult.rows[0].id
        }
      }
      
      // 创建工单
      const woResult = await client.query(`
        INSERT INTO drone.work_orders 
        (assignee, road_code, road_name, start_mileage, end_mileage, total_area, status, priority, due_date, notes)
        VALUES ($1, $2, $3, $4, $5, $6, 'dispatched', $7, $8, $9)
        RETURNING *
      `, [assigneeId, roadCode, roadName, startMileage, endMileage, totalArea, priority, dueDate, notes])
      
      const workOrder = woResult.rows[0]
      
      // 关联病害
      for (const defectId of defectIds) {
        await client.query(
          'INSERT INTO drone.work_order_defects (work_order_id, defect_id) VALUES ($1, $2)',
          [workOrder.id, defectId]
        )
        await client.query(
          "UPDATE drone.defects SET status = 'dispatched', assigned_to = $1 WHERE id = $2",
          [assigneeId, defectId]
        )
      }
      
      await client.query('COMMIT')
      res.json(workOrder)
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

// 更新工单状态
router.put('/workorders/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body
    
    const result = await pool.query(`
      UPDATE drone.work_orders 
      SET status = $1, completed_at = CASE WHEN $1 = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END
      WHERE id = $2
      RETURNING *
    `, [status, id])
    
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ==================== 结算管理 ====================

// 获取结算单列表
router.get('/settlements', async (req, res) => {
  try {
    const { status, contractorId } = req.query
    let query = `
      SELECT s.*, u.real_name as contractor_name
      FROM drone.settlements s
      LEFT JOIN drone.users u ON s.contractor_id = u.id
      WHERE 1=1
    `
    const params = []
    
    if (status) {
      params.push(status)
      query += ` AND s.status = $${params.length}`
    }
    if (contractorId) {
      params.push(contractorId)
      query += ` AND s.contractor_id = $${params.length}`
    }
    
    query += ' ORDER BY s.settlement_date DESC'
    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// 创建结算单
router.post('/settlements', async (req, res) => {
  try {
    const { contractorId, contractorType, roadCode, roadName, startMileage, endMileage, workOrderIds, totalQuantity, unitPrice, totalAmount, settlementDate, notes } = req.body
    
    const result = await pool.query(`
      INSERT INTO drone.settlements 
      (contractor_id, contractor_type, road_code, road_name, start_mileage, end_mileage, work_order_ids, total_quantity, unit_price, total_amount, status, settlement_date, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'unpaid', $11, $12)
      RETURNING *
    `, [contractorId, contractorType, roadCode, roadName, startMileage, endMileage, workOrderIds, totalQuantity, unitPrice, totalAmount, settlementDate, notes])
    
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
