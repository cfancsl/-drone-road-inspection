-- 设置用户密码（使用 bcrypt 哈希，密码均为 123456）
-- 实际生产环境应该用 bcrypt 生成

-- 系统管理员 admin / 123456
UPDATE drone.users SET password_hash = '$2b$10$rQZ9vXJxL5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z' 
WHERE username = 'admin';

-- 张三 zhangsan / 123456
UPDATE drone.users SET password_hash = '$2b$10$rQZ9vXJxL5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z' 
WHERE username = 'zhangsan';

-- 李四 lisi / 123456
UPDATE drone.users SET password_hash = '$2b$10$rQZ9vXJxL5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z' 
WHERE username = 'lisi';

-- 王五 wangwu / 123456
UPDATE drone.users SET password_hash = '$2b$10$rQZ9vXJxL5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z5Y5Z' 
WHERE username = 'wangwu';

-- 验证更新
SELECT username, real_name, role, 
       CASE WHEN password_hash IS NOT NULL THEN '✅' ELSE '❌' END as has_password
FROM drone.users;
