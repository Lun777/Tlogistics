import { Result, Button } from "antd";
import { Link } from "react-router-dom";

const NotFound = () => (
  <Result
    status="404"
    title="404"
    subTitle="Страница не найдена"
    extra={
      <Button type="primary">
        <Link to="/auth">Перейти ко входу</Link>
      </Button>
    }
  />
);

export default NotFound;
